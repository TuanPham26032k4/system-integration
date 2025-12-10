from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
import pandas as pd
import io

# --- QUAN TRỌNG: Import đúng tên hàm từ database.py ---
from database import get_sql_db, get_mysql_db

app = FastAPI()

# --- CẤU HÌNH CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Cho phép Frontend (localhost:3000) gọi API
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ===========================
# DTO (DATA TRANSFER OBJECTS)
# ===========================

class LoginRequest(BaseModel):
    username: str
    password: str

class EmployeeCreateRequest(BaseModel):
    FirstName: str
    LastName: str
    Email: str
    Phone: str
    DepartmentID: int
    JobID: int
    Salary: float

class EmployeeUpdateSchema(BaseModel):
    FirstName: str
    LastName: str
    Email: str
    Phone: str
    DepartmentID: int
    JobID: int
    Salary: float
    Status: str = "Active"

class DepartmentRequest(BaseModel):
    DepartmentName: str
    ManagerID: Optional[int] = None

class JobRequest(BaseModel):
    JobTitle: str
    MinSalary: float
    MaxSalary: float

# ===========================
# API AUTHENTICATION
# ===========================

@app.post("/api/login")
def login(data: LoginRequest):
    # Đăng nhập giả lập (Hardcode)
    if data.username == "admin" and data.password == "123":
        return {
            "token": "fake-jwt-token-cho-admin",
            "user": { "id": 1, "name": "Super Admin", "role": "ADMIN" }
        }
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sai tài khoản hoặc mật khẩu!")

# ===========================
# API NHÂN VIÊN
# ===========================

@app.get("/api/employees")
def get_employees(db: Session = Depends(get_sql_db)):
    query = text("""
        SELECT 
            e.EmployeeID, 
            (a.LastName + ' ' + a.FirstName) AS FullName, 
            a.Email, 
            e.Status, 
            d.DepartmentName, 
            j.JobTitle 
        FROM Employees e
        JOIN Applicants a ON e.ApplicantID = a.ApplicantID
        JOIN Jobs j ON a.JobID = j.JobID
        LEFT JOIN Departments d ON e.DepartmentID = d.DepartmentID
    """)
    result = db.execute(query).fetchall()
    return [
        {
            "id": row.EmployeeID, "name": row.FullName, "email": row.Email, 
            "dept": row.DepartmentName, "role": row.JobTitle, "status": row.Status
        } for row in result
    ]

@app.get("/api/employees/{id}")
def get_employee_detail(id: int, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    # 1. Lấy thông tin cơ bản từ SQL Server
    emp_query = text("""
        SELECT e.EmployeeID, a.FirstName, a.LastName, (a.LastName + ' ' + a.FirstName) AS FullName, 
               a.Email, a.Phone, d.DepartmentName, j.JobTitle, e.HireDate, e.Status, e.Salary
        FROM Employees e
        JOIN Applicants a ON e.ApplicantID = a.ApplicantID
        JOIN Jobs j ON a.JobID = j.JobID
        LEFT JOIN Departments d ON e.DepartmentID = d.DepartmentID
        WHERE e.EmployeeID = :id
    """)
    emp = db_sql.execute(emp_query, {"id": id}).fetchone()
    
    if not emp:
        raise HTTPException(status_code=404, detail="Không tìm thấy nhân viên")

    # 2. Lấy lịch sử lương
    payroll_query = text("SELECT PayDate, BaseSalary, Bonus, Deductions, (BaseSalary + Bonus - Deductions) as NetSalary FROM Payroll WHERE EmployeeID = :id ORDER BY PayDate DESC")
    payrolls = db_sql.execute(payroll_query, {"id": id}).fetchall()

    # 3. Lấy lịch sử chấm công (MySQL)
    att_query = text("SELECT AttendanceMonth, WorkDays, AbsentDays, LeaveDays FROM attendance WHERE EmployeeID = :id ORDER BY AttendanceMonth DESC")
    attendance = db_mysql.execute(att_query, {"id": id}).fetchall()

    return {
        "info": {
            "id": emp.EmployeeID, "name": emp.FullName, "first_name": emp.FirstName, "last_name": emp.LastName,
            "email": emp.Email, "phone": emp.Phone, "dept": emp.DepartmentName, "role": emp.JobTitle,
            "hire_date": str(emp.HireDate), "status": emp.Status, "salary": emp.Salary
        },
        "payroll_history": [{"date": str(r.PayDate), "base": r.BaseSalary, "net": r.NetSalary, "bonus": r.Bonus} for r in payrolls],
        "attendance_history": [{"month": str(r.AttendanceMonth), "work": r.WorkDays, "absent": r.AbsentDays, "leave": r.LeaveDays} for r in attendance]
    }

@app.post("/api/employees")
def create_employee(req: EmployeeCreateRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        # 1. SQL SERVER: Tạo Applicant -> Employee -> Payroll
        applicant_query = text("INSERT INTO Applicants (FirstName, LastName, Email, Phone, ApplicationDate, Status, JobID) OUTPUT INSERTED.ApplicantID VALUES (:fname, :lname, :email, :phone, GETDATE(), 'Hired', :job)")
        new_applicant_id = db_sql.execute(applicant_query, {"fname": req.FirstName, "lname": req.LastName, "email": req.Email, "phone": req.Phone, "job": req.JobID}).fetchone()[0]

        emp_query = text("INSERT INTO Employees (ApplicantID, DepartmentID, HireDate, Salary, Status) OUTPUT INSERTED.EmployeeID VALUES (:app_id, :dept, GETDATE(), :salary, 'Active')")
        new_emp_id = db_sql.execute(emp_query, {"app_id": new_applicant_id, "dept": req.DepartmentID, "salary": req.Salary}).fetchone()[0]

        db_sql.execute(text("INSERT INTO Payroll (EmployeeID, PayDate, BaseSalary, Bonus, Deductions) VALUES (:eid, GETDATE(), :base, 0, 0)"), {"eid": new_emp_id, "base": req.Salary})

        # 2. MYSQL: Đồng bộ Employee -> Salaries -> Attendance
        full_name = f"{req.LastName} {req.FirstName}"
        db_mysql.execute(text("INSERT INTO employees (EmployeeID, FullName, DepartmentID, PositionID, Status) VALUES (:id, :name, :dept, :pos, 'Active')"), 
                         {"id": new_emp_id, "name": full_name, "dept": req.DepartmentID, "pos": req.JobID})
        
        current_date = date.today()
        db_mysql.execute(text("INSERT INTO salaries (EmployeeID, SalaryMonth, BaseSalary, Bonus, Deductions, NetSalary) VALUES (:id, :month, :base, 0, 0, :base)"), 
                         {"id": new_emp_id, "month": current_date, "base": req.Salary})
        
        db_mysql.execute(text("INSERT INTO attendance (EmployeeID, WorkDays, AbsentDays, LeaveDays, AttendanceMonth) VALUES (:id, 0, 0, 0, :month)"), 
                         {"id": new_emp_id, "month": current_date})

        db_sql.commit()
        db_mysql.commit()
        return {"message": "Thêm nhân viên thành công", "id": new_emp_id}
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/employees/{employee_id}")
def update_employee(employee_id: int, emp_data: EmployeeUpdateSchema, db: Session = Depends(get_sql_db)):
    try:
        # Lấy ApplicantID từ bảng Employees
        app_id = db.execute(text("SELECT ApplicantID FROM Employees WHERE EmployeeID = :id"), {"id": employee_id}).scalar()
        
        if not app_id:
            raise HTTPException(status_code=404, detail="Không tìm thấy nhân viên")

        # Cập nhật thông tin cá nhân (Applicants)
        update_applicant = text("""
            UPDATE Applicants 
            SET FirstName = :fname, LastName = :lname, Email = :email, Phone = :phone, JobID = :job
            WHERE ApplicantID = :app_id
        """)
        db.execute(update_applicant, {
            "fname": emp_data.FirstName, "lname": emp_data.LastName, 
            "email": emp_data.Email, "phone": emp_data.Phone, 
            "job": emp_data.JobID, "app_id": app_id
        })

        # Cập nhật thông tin công việc (Employees)
        update_employee_sql = text("""
            UPDATE Employees 
            SET DepartmentID = :dept, Salary = :salary, Status = :status
            WHERE EmployeeID = :emp_id
        """)
        db.execute(update_employee_sql, {
            "dept": emp_data.DepartmentID, "salary": emp_data.Salary, 
            "status": emp_data.Status, "emp_id": employee_id
        })
        
        db.commit()
        return {"message": "Cập nhật thành công"}

    except Exception as e:
        db.rollback()
        print(f"Lỗi Update: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Lỗi Server: {str(e)}")

@app.delete("/api/employees/{id}")
def delete_employee(id: int, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        # Xóa SQL Server (Payroll, Dept Manager, Shareholder, Employee, Applicant)
        db_sql.execute(text("DELETE FROM Payroll WHERE EmployeeID = :id"), {"id": id})
        db_sql.execute(text("UPDATE Departments SET ManagerID = NULL WHERE ManagerID = :id"), {"id": id})
        
        shareholder_id = db_sql.execute(text("SELECT ShareholderID FROM Shareholders WHERE EmployeeID = :id"), {"id": id}).scalar()
        if shareholder_id:
            db_sql.execute(text("DELETE FROM Dividends WHERE ShareholderID = :sid"), {"sid": shareholder_id})
            db_sql.execute(text("DELETE FROM Shareholders WHERE ShareholderID = :sid"), {"sid": shareholder_id})

        app_id = db_sql.execute(text("SELECT ApplicantID FROM Employees WHERE EmployeeID = :id"), {"id": id}).scalar()
        db_sql.execute(text("DELETE FROM Employees WHERE EmployeeID = :id"), {"id": id})
        if app_id:
            db_sql.execute(text("DELETE FROM Applicants WHERE ApplicantID = :id"), {"id": app_id})

        # Xóa MySQL (Salaries, Attendance, Employee)
        db_mysql.execute(text("DELETE FROM salaries WHERE EmployeeID = :id"), {"id": id})
        db_mysql.execute(text("DELETE FROM attendance WHERE EmployeeID = :id"), {"id": id})
        db_mysql.execute(text("DELETE FROM employees WHERE EmployeeID = :id"), {"id": id})

        db_sql.commit()
        db_mysql.commit()
        return {"message": "Đã xóa nhân viên"}
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# ===========================
# API PHÒNG BAN & CHỨC VỤ
# ===========================

@app.get("/api/departments")
def get_departments(db: Session = Depends(get_sql_db)):
    query = text("""
        SELECT d.DepartmentID, d.DepartmentName, (a.LastName + ' ' + a.FirstName) as ManagerName, COUNT(e.EmployeeID) as EmpCount
        FROM Departments d
        LEFT JOIN Employees e ON d.DepartmentID = e.DepartmentID
        LEFT JOIN Employees mgr ON d.ManagerID = mgr.EmployeeID
        LEFT JOIN Applicants a ON mgr.ApplicantID = a.ApplicantID
        GROUP BY d.DepartmentID, d.DepartmentName, a.LastName, a.FirstName
    """)
    result = db.execute(query).fetchall()
    return [{ "id": row.DepartmentID, "name": row.DepartmentName, "manager": row.ManagerName or "Chưa bổ nhiệm", "count": row.EmpCount } for row in result]

@app.post("/api/departments")
def create_department(req: DepartmentRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        res = db_sql.execute(text("INSERT INTO Departments (DepartmentName, ManagerID) OUTPUT INSERTED.DepartmentID VALUES (:name, :mgr)"), {"name": req.DepartmentName, "mgr": req.ManagerID}).fetchone()
        new_id = res[0]
        db_mysql.execute(text("INSERT INTO departments (DepartmentID, DepartmentName) VALUES (:id, :name)"), {"id": new_id, "name": req.DepartmentName})
        db_sql.commit()
        db_mysql.commit()
        return {"message": "Tạo phòng thành công", "id": new_id}
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/departments/{id}")
def update_department(id: int, req: DepartmentRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        db_sql.execute(text("UPDATE Departments SET DepartmentName = :name, ManagerID = :mgr WHERE DepartmentID = :id"), {"name": req.DepartmentName, "mgr": req.ManagerID, "id": id})
        db_mysql.execute(text("UPDATE departments SET DepartmentName = :name WHERE DepartmentID = :id"), {"name": req.DepartmentName, "id": id})
        db_sql.commit()
        db_mysql.commit()
        return {"message": "Cập nhật thành công"}
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/departments/{id}")
def delete_department(id: int, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        count = db_sql.execute(text("SELECT COUNT(*) FROM Employees WHERE DepartmentID = :id"), {"id": id}).scalar()
        if count > 0: raise HTTPException(status_code=400, detail=f"Còn {count} nhân viên trong phòng.")
        db_mysql.execute(text("DELETE FROM departments WHERE DepartmentID = :id"), {"id": id})
        db_sql.execute(text("DELETE FROM Departments WHERE DepartmentID = :id"), {"id": id})
        db_sql.commit()
        db_mysql.commit()
        return {"message": "Đã xóa phòng ban"}
    except HTTPException as he: raise he
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/positions")
def get_positions(db: Session = Depends(get_sql_db)):
    result = db.execute(text("SELECT JobID, JobTitle, MinSalary, MaxSalary FROM Jobs")).fetchall()
    return [{ "id": row.JobID, "title": row.JobTitle, "min_salary": row.MinSalary, "max_salary": row.MaxSalary } for row in result]

@app.post("/api/positions")
def create_position(req: JobRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        res = db_sql.execute(text("INSERT INTO Jobs (JobTitle, MinSalary, MaxSalary) OUTPUT INSERTED.JobID VALUES (:title, :min, :max)"), {"title": req.JobTitle, "min": req.MinSalary, "max": req.MaxSalary}).fetchone()
        new_id = res[0]
        db_mysql.execute(text("INSERT INTO positions (PositionID, PositionName) VALUES (:id, :name)"), {"id": new_id, "name": req.JobTitle})
        db_sql.commit()
        db_mysql.commit()
        return {"message": "Tạo chức vụ thành công", "id": new_id}
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/positions/{id}")
def update_position(id: int, req: JobRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        db_sql.execute(text("UPDATE Jobs SET JobTitle = :title, MinSalary = :min, MaxSalary = :max WHERE JobID = :id"), {"title": req.JobTitle, "min": req.MinSalary, "max": req.MaxSalary, "id": id})
        db_mysql.execute(text("UPDATE positions SET PositionName = :name WHERE PositionID = :id"), {"name": req.JobTitle, "id": id})
        db_sql.commit()
        db_mysql.commit()
        return {"message": "Cập nhật thành công"}
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/positions/{id}")
def delete_position(id: int, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        count = db_sql.execute(text("SELECT COUNT(*) FROM Applicants WHERE JobID = :id"), {"id": id}).scalar()
        if count > 0: raise HTTPException(status_code=400, detail=f"Có {count} nhân viên đang giữ chức vụ này.")
        db_mysql.execute(text("DELETE FROM positions WHERE PositionID = :id"), {"id": id})
        db_sql.execute(text("DELETE FROM Jobs WHERE JobID = :id"), {"id": id})
        db_sql.commit()
        db_mysql.commit()
        return {"message": "Đã xóa chức vụ"}
    except HTTPException as he: raise he
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# ===========================
# API LƯƠNG & CHẤM CÔNG
# ===========================

@app.get("/api/payroll")
def get_payroll(db: Session = Depends(get_sql_db)):
    query = text("""
        SELECT p.PayrollID, (a.LastName + ' ' + a.FirstName) AS FullName, d.DepartmentName,
               p.BaseSalary, p.Bonus, p.Deductions, (p.BaseSalary + p.Bonus - p.Deductions) AS NetSalary, p.PayDate
        FROM Payroll p
        JOIN Employees e ON p.EmployeeID = e.EmployeeID
        JOIN Applicants a ON e.ApplicantID = a.ApplicantID
        JOIN Departments d ON e.DepartmentID = d.DepartmentID
    """)
    result = db.execute(query).fetchall()
    return [{ "id": row.PayrollID, "name": row.FullName, "dept": row.DepartmentName, "base": row.BaseSalary, "bonus": row.Bonus, "deduct": row.Deductions, "net": row.NetSalary, "month": str(row.PayDate), "status": "Paid" } for row in result]

@app.get("/api/payroll/export")
def export_payroll(db: Session = Depends(get_sql_db)):
    try:
        query = text("""
            SELECT e.EmployeeID, (a.LastName + ' ' + a.FirstName) AS FullName, d.DepartmentName,
                   p.BaseSalary, p.Bonus, p.Deductions, (p.BaseSalary + p.Bonus - p.Deductions) AS NetSalary, p.PayDate
            FROM Payroll p
            JOIN Employees e ON p.EmployeeID = e.EmployeeID
            JOIN Applicants a ON e.ApplicantID = a.ApplicantID
            JOIN Departments d ON e.DepartmentID = d.DepartmentID
        """)
        records = db.execute(query).fetchall()
        data = []
        for p in records:
            data.append({
                "Mã NV": p.EmployeeID, "Họ và tên": p.FullName, "Phòng ban": p.DepartmentName,
                "Lương Cơ Bản": p.BaseSalary, "Thưởng": p.Bonus, "Khấu trừ": p.Deductions,
                "Thực Nhận": p.NetSalary, "Kỳ Lương": str(p.PayDate)
            })
        
        df = pd.DataFrame(data)
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='BangLuong')
        output.seek(0)
        
        filename = f"Bang_Luong_{datetime.now().strftime('%d%m%Y')}.xlsx"
        headers = {
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Access-Control-Expose-Headers": "Content-Disposition"
        }
        return StreamingResponse(output, headers=headers, media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/payroll/calculate")
def calculate_payroll(db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    try:
        target_month = '2025-10-01'
        attendances = db_mysql.execute(text("SELECT EmployeeID, WorkDays, AbsentDays FROM attendance WHERE AttendanceMonth = :month"), {"month": target_month}).fetchall()
        
        count = 0
        standard_days = 22
        for att in attendances:
            payroll = db_sql.execute(text("SELECT BaseSalary, Bonus FROM Payroll WHERE EmployeeID = :id AND PayDate = :month"), {"id": att.EmployeeID, "month": target_month}).fetchone()
            if payroll:
                base = float(payroll.BaseSalary)
                bonus = float(payroll.Bonus or 0)
                
                daily_wage = base / standard_days
                deduction = round(daily_wage * att.AbsentDays, 2)
                net = round((daily_wage * att.WorkDays) + bonus, 2)

                db_sql.execute(text("UPDATE Payroll SET Deductions = :d WHERE EmployeeID = :id AND PayDate = :m"), {"d": deduction, "id": att.EmployeeID, "m": target_month})
                db_mysql.execute(text("UPDATE salaries SET Deductions = :d, NetSalary = :n WHERE EmployeeID = :id AND SalaryMonth = :m"), {"d": deduction, "n": net, "id": att.EmployeeID, "m": target_month})
                count += 1
        
        db_sql.commit()
        db_mysql.commit()
        return {"message": f"Đã tính lương cho {count} nhân viên", "count": count}
    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/attendance")
def get_attendance(db: Session = Depends(get_mysql_db)):
    query = text("SELECT a.AttendanceID, e.FullName, a.WorkDays, a.AbsentDays, a.LeaveDays, a.AttendanceMonth FROM attendance a JOIN employees e ON a.EmployeeID = e.EmployeeID ORDER BY a.AttendanceMonth DESC")
    result = db.execute(query).fetchall()
    return [{ "id": row.AttendanceID, "name": row.FullName, "work_days": row.WorkDays, "absent_days": row.AbsentDays, "leave_days": row.LeaveDays, "month": str(row.AttendanceMonth), "status": "Warning" if row.AbsentDays > 0 else "Good" } for row in result]

@app.get("/api/dashboard")
def get_dashboard_stats(db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    total_emp = db_sql.execute(text("SELECT COUNT(*) FROM Employees")).scalar()
    total_dept = db_sql.execute(text("SELECT COUNT(*) FROM Departments")).scalar()
    total_salary = db_mysql.execute(text("SELECT SUM(NetSalary) FROM salaries")).scalar() or 0
    att_stats = db_mysql.execute(text("SELECT SUM(WorkDays), SUM(AbsentDays) FROM attendance")).fetchone()
    total_days = (att_stats[0] or 0) + (att_stats[1] or 0)
    rate = round(((att_stats[0] or 0) / total_days * 100), 1) if total_days > 0 else 0
    return { "total_employees": total_emp, "total_departments": total_dept, "total_salary": total_salary, "attendance_rate": rate }

@app.get("/api/reports")
def get_reports(db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    salary_trend = [{"name": f"Tháng {r.SalaryMonth.month}", "total": float(r.Total)} for r in db_mysql.execute(text("SELECT SalaryMonth, SUM(NetSalary) as Total FROM salaries GROUP BY SalaryMonth LIMIT 6")).fetchall()]
    dept_structure = [{"name": r.DepartmentName, "value": r.Cnt} for r in db_sql.execute(text("SELECT d.DepartmentName, COUNT(e.EmployeeID) as Cnt FROM Departments d LEFT JOIN Employees e ON d.DepartmentID = e.DepartmentID GROUP BY d.DepartmentName")).fetchall()]
    att_data = db_mysql.execute(text("SELECT SUM(WorkDays) as W, SUM(AbsentDays) as A, SUM(LeaveDays) as L FROM attendance")).fetchone()
    total_work = int(att_data.W or 0)
    total_absent = int(att_data.A or 0) + int(att_data.L or 0)
    return { "salary_trend": salary_trend, "dept_structure": dept_structure, "attendance_ratio": [{"name": "Đi làm", "value": total_work}, {"name": "Nghỉ/Vắng", "value": total_absent}] }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)