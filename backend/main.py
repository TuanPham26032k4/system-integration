from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime
import pandas as pd
import io
import traceback
from docx import Document 
from docx.shared import Inches
import base64

# --- IMPORT DATABASE (Đảm bảo file database.py của bạn đã đúng) ---
from database import get_sql_db, get_mysql_db

app = FastAPI(title="HR Dashboard API - Stable Version")

# --- CẤU HÌNH CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================================
# 1. DATA TRANSFER OBJECTS (DTO / SCHEMA)
# ==========================================

class LoginRequest(BaseModel):
    username: str
    password: str

# DTO Nhân viên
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

# DTO Phòng ban
class DepartmentRequest(BaseModel):
    DepartmentName: str
    ManagerID: Optional[int] = None

# DTO Chức vụ
class JobRequest(BaseModel):
    JobTitle: str
    MinSalary: float
    MaxSalary: float

# ==========================================
# 2. API HỆ THỐNG & AUTH
# ==========================================

@app.get("/")
def root():
    return {"status": "ok", "message": "System is running perfectly!"}

@app.post("/api/login")
def login(data: LoginRequest):
    if data.username == "admin" and data.password == "123":
        return {
            "token": "admin-token-secret-123",
            "user": {
                "id": 1,
                "name": "Administrator",
                "role": "ADMIN",
                "avatar": "A"
            }
        }
    raise HTTPException(status_code=401, detail="Tài khoản hoặc mật khẩu không đúng")

# ==========================================
# 3. QUẢN LÝ NHÂN VIÊN (EMPLOYEES)
# ==========================================

@app.get("/api/employees")
def get_all_employees(db: Session = Depends(get_sql_db)):
    """Lấy danh sách nhân viên từ SQL Server"""
    try:
        query = text("""
            SELECT 
                e.EmployeeID, 
                (a.LastName + ' ' + a.FirstName) AS FullName, 
                a.Email, 
                d.DepartmentName, 
                j.JobTitle, 
                e.Status 
            FROM Employees e
            JOIN Applicants a ON e.ApplicantID = a.ApplicantID
            JOIN Jobs j ON a.JobID = j.JobID
            LEFT JOIN Departments d ON e.DepartmentID = d.DepartmentID
            ORDER BY e.EmployeeID DESC
        """)
        result = db.execute(query).fetchall()
        
        return [
            {
                "id": row.EmployeeID,
                "name": row.FullName,
                "email": row.Email,
                "dept": row.DepartmentName or "Chưa phân bổ",
                "role": row.JobTitle,
                "status": row.Status
            }
            for row in result
        ]
    except Exception as e:
        print(f"Lỗi Get Employees: {e}")
        return []

@app.get("/api/employees/{id}")
def get_employee_detail(id: int, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Lấy chi tiết nhân viên + Lịch sử lương + Chấm công"""
    try:
        # 1. Thông tin cơ bản (SQL Server)
        emp_query = text("""
            SELECT 
                e.EmployeeID, a.FirstName, a.LastName, 
                (a.LastName + ' ' + a.FirstName) AS FullName, 
                a.Email, a.Phone, 
                d.DepartmentName, j.JobTitle, 
                e.HireDate, e.Status, e.Salary
            FROM Employees e
            JOIN Applicants a ON e.ApplicantID = a.ApplicantID
            JOIN Jobs j ON a.JobID = j.JobID
            LEFT JOIN Departments d ON e.DepartmentID = d.DepartmentID
            WHERE e.EmployeeID = :id
        """)
        emp = db_sql.execute(emp_query, {"id": id}).fetchone()
        
        if not emp:
            raise HTTPException(status_code=404, detail="Nhân viên không tồn tại")

        # 2. Lịch sử lương (SQL Server)
        payroll_query = text("""
            SELECT PayDate, BaseSalary, Bonus, Deductions, 
                   (BaseSalary + Bonus - Deductions) as NetSalary
            FROM Payroll
            WHERE EmployeeID = :id
            ORDER BY PayDate DESC
        """)
        payrolls = db_sql.execute(payroll_query, {"id": id}).fetchall()

        # 3. Lịch sử chấm công (MySQL)
        att_query = text("""
            SELECT AttendanceMonth, WorkDays, AbsentDays, LeaveDays
            FROM attendance
            WHERE EmployeeID = :id
            ORDER BY AttendanceMonth DESC
        """)
        attendance = db_mysql.execute(att_query, {"id": id}).fetchall()

        return {
            "info": {
                "id": emp.EmployeeID,
                "name": emp.FullName,
                "first_name": emp.FirstName,
                "last_name": emp.LastName,
                "email": emp.Email,
                "phone": emp.Phone,
                "dept": emp.DepartmentName,
                "role": emp.JobTitle,
                "hire_date": str(emp.HireDate),
                "status": emp.Status,
                "salary": emp.Salary
            },
            "payroll_history": [
                {
                    "date": str(p.PayDate),
                    "base": p.BaseSalary,
                    "bonus": p.Bonus,
                    "deduct": p.Deductions,
                    "net": p.NetSalary
                } for p in payrolls
            ],
            "attendance_history": [
                {
                    "month": str(a.AttendanceMonth),
                    "work": a.WorkDays,
                    "absent": a.AbsentDays,
                    "leave": a.LeaveDays
                } for a in attendance
            ]
        }
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/employees")
def create_employee(req: EmployeeCreateRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Tạo nhân viên mới - Đồng bộ SQL Server & MySQL"""
    print(f"--- Đang tạo nhân viên: {req.LastName} {req.FirstName} ---")
    try:
        # BƯỚC 1: SQL SERVER
        # 1.1 Tạo Applicant
        app_sql = text("""
            INSERT INTO Applicants (FirstName, LastName, Email, Phone, ApplicationDate, Status, JobID)
            OUTPUT INSERTED.ApplicantID
            VALUES (:fn, :ln, :em, :ph, GETDATE(), 'Hired', :job)
        """)
        app_id = db_sql.execute(app_sql, {
            "fn": req.FirstName, "ln": req.LastName, "em": req.Email, "ph": req.Phone, "job": req.JobID
        }).fetchone()[0]

        # 1.2 Tạo Employee
        emp_sql = text("""
            INSERT INTO Employees (ApplicantID, DepartmentID, HireDate, Salary, Status)
            OUTPUT INSERTED.EmployeeID
            VALUES (:aid, :did, GETDATE(), :sal, 'Active')
        """)
        emp_id = db_sql.execute(emp_sql, {
            "aid": app_id, "did": req.DepartmentID, "sal": req.Salary
        }).fetchone()[0]

        # 1.3 Tạo Payroll khởi tạo
        pay_sql = text("""
            INSERT INTO Payroll (EmployeeID, PayDate, BaseSalary, Bonus, Deductions)
            VALUES (:eid, GETDATE(), :sal, 0, 0)
        """)
        db_sql.execute(pay_sql, {"eid": emp_id, "sal": req.Salary})

        # BƯỚC 2: MYSQL (Đồng bộ)
        full_name = f"{req.LastName} {req.FirstName}"
        
        # 2.1 Tạo Employee MySQL
        mysql_emp = text("""
            INSERT INTO employees (EmployeeID, FullName, DepartmentID, PositionID, Status)
            VALUES (:id, :name, :dept, :pos, 'Active')
        """)
        db_mysql.execute(mysql_emp, {
            "id": emp_id, "name": full_name, "dept": req.DepartmentID, "pos": req.JobID
        })

        # 2.2 Tạo Salary MySQL
        mysql_sal = text("""
            INSERT INTO salaries (EmployeeID, SalaryMonth, BaseSalary, Bonus, Deductions, NetSalary)
            VALUES (:id, CURDATE(), :base, 0, 0, :base)
        """)
        db_mysql.execute(mysql_sal, {"id": emp_id, "base": req.Salary})

        # 2.3 Tạo Attendance MySQL
        mysql_att = text("""
            INSERT INTO attendance (EmployeeID, WorkDays, AbsentDays, LeaveDays, AttendanceMonth)
            VALUES (:id, 0, 0, 0, CURDATE())
        """)
        db_mysql.execute(mysql_att, {"id": emp_id})

        # BƯỚC 3: COMMIT
        db_sql.commit()
        db_mysql.commit()
        
        return {"message": "Thêm nhân viên thành công", "id": emp_id}

    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Lỗi tạo nhân viên: {str(e)}")

@app.put("/api/employees/{id}")
def update_employee(id: int, req: EmployeeUpdateSchema, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Cập nhật nhân viên"""
    try:
        # 1. Lấy ApplicantID
        app_id = db_sql.execute(text("SELECT ApplicantID FROM Employees WHERE EmployeeID = :id"), {"id": id}).scalar()
        if not app_id:
            raise HTTPException(status_code=404, detail="Không tìm thấy nhân viên")

        # 2. Update SQL Server (Applicants)
        sql_app = text("""
            UPDATE Applicants 
            SET FirstName = :fn, LastName = :ln, Email = :em, Phone = :ph, JobID = :job
            WHERE ApplicantID = :aid
        """)
        db_sql.execute(sql_app, {
            "fn": req.FirstName, "ln": req.LastName, "em": req.Email, 
            "ph": req.Phone, "job": req.JobID, "aid": app_id
        })

        # 3. Update SQL Server (Employees)
        sql_emp = text("""
            UPDATE Employees 
            SET DepartmentID = :did, Salary = :sal, Status = :st
            WHERE EmployeeID = :eid
        """)
        db_sql.execute(sql_emp, {
            "did": req.DepartmentID, "sal": req.Salary, 
            "st": req.Status, "eid": id
        })

        # 4. Update MySQL (Employees - Đồng bộ tên & phòng)
        full_name = f"{req.LastName} {req.FirstName}"
        mysql_emp = text("""
            UPDATE employees 
            SET FullName = :name, DepartmentID = :dept, PositionID = :pos, Status = :st
            WHERE EmployeeID = :id
        """)
        db_mysql.execute(mysql_emp, {
            "name": full_name, "dept": req.DepartmentID, 
            "pos": req.JobID, "st": req.Status, "id": id
        })

        db_sql.commit()
        db_mysql.commit()
        return {"message": "Cập nhật thành công"}

    except Exception as e:
        db_sql.rollback()
        db_mysql.rollback()
        print(f"Lỗi Update: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/employees/{id}")
def delete_employee(id: int, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Xóa nhân viên - Xử lý sạch sẽ FK"""
    try:
        # SQL Server: Xóa theo thứ tự ngược
        db_sql.execute(text("DELETE FROM Payroll WHERE EmployeeID = :id"), {"id": id})
        db_sql.execute(text("UPDATE Departments SET ManagerID = NULL WHERE ManagerID = :id"), {"id": id})
        
        # Xóa Cổ đông nếu có
        sid = db_sql.execute(text("SELECT ShareholderID FROM Shareholders WHERE EmployeeID = :id"), {"id": id}).scalar()
        if sid:
            db_sql.execute(text("DELETE FROM Dividends WHERE ShareholderID = :sid"), {"sid": sid})
            db_sql.execute(text("DELETE FROM Shareholders WHERE ShareholderID = :sid"), {"sid": sid})

        # Xóa Employee & Applicant
        aid = db_sql.execute(text("SELECT ApplicantID FROM Employees WHERE EmployeeID = :id"), {"id": id}).scalar()
        db_sql.execute(text("DELETE FROM Employees WHERE EmployeeID = :id"), {"id": id})
        if aid:
            db_sql.execute(text("DELETE FROM Applicants WHERE ApplicantID = :id"), {"id": aid})

        # MySQL: Xóa theo thứ tự ngược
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

# ==========================================
# 4. QUẢN LÝ PHÒNG BAN (DEPARTMENTS)
# ==========================================

@app.get("/api/departments")
def get_departments(db: Session = Depends(get_sql_db)):
    """Lấy danh sách phòng ban"""
    query = text("""
        SELECT 
            d.DepartmentID, 
            d.DepartmentName, 
            (a.LastName + ' ' + a.FirstName) as ManagerName, 
            COUNT(e.EmployeeID) as EmpCount
        FROM Departments d
        LEFT JOIN Employees e ON d.DepartmentID = e.DepartmentID
        LEFT JOIN Employees mgr ON d.ManagerID = mgr.EmployeeID
        LEFT JOIN Applicants a ON mgr.ApplicantID = a.ApplicantID
        GROUP BY d.DepartmentID, d.DepartmentName, a.LastName, a.FirstName
    """)
    result = db.execute(query).fetchall()
    return [
        {
            "id": r.DepartmentID, 
            "name": r.DepartmentName, 
            "manager": r.ManagerName or "Trống", 
            "count": r.EmpCount
        } for r in result
    ]

@app.post("/api/departments")
def create_department(req: DepartmentRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Tạo phòng ban mới"""
    try:
        # SQL Server
        sql = text("""
            INSERT INTO Departments (DepartmentName, ManagerID) 
            OUTPUT INSERTED.DepartmentID 
            VALUES (:name, :mgr)
        """)
        new_id = db_sql.execute(sql, {"name": req.DepartmentName, "mgr": req.ManagerID}).fetchone()[0]

        # MySQL (Đồng bộ)
        mysql = text("INSERT INTO departments (DepartmentID, DepartmentName) VALUES (:id, :name)")
        db_mysql.execute(mysql, {"id": new_id, "name": req.DepartmentName})

        db_sql.commit()
        db_mysql.commit()
        return {"message": "Tạo phòng ban thành công", "id": new_id}
    except Exception as e:
        db_sql.rollback(); db_mysql.rollback()
        print(f"Lỗi tạo phòng: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/departments/{id}")
def update_department(id: int, req: DepartmentRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Cập nhật phòng ban"""
    try:
        # SQL Server
        db_sql.execute(text("UPDATE Departments SET DepartmentName = :n, ManagerID = :m WHERE DepartmentID = :id"), 
                       {"n": req.DepartmentName, "m": req.ManagerID, "id": id})
        # MySQL
        db_mysql.execute(text("UPDATE departments SET DepartmentName = :n WHERE DepartmentID = :id"), 
                         {"n": req.DepartmentName, "id": id})
        
        db_sql.commit(); db_mysql.commit()
        return {"message": "Cập nhật thành công"}
    except Exception as e:
        db_sql.rollback(); db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/departments/{id}")
def delete_department(id: int, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Xóa phòng ban (Kiểm tra ràng buộc nhân viên)"""
    try:
        count = db_sql.execute(text("SELECT COUNT(*) FROM Employees WHERE DepartmentID = :id"), {"id": id}).scalar()
        if count > 0:
            raise HTTPException(status_code=400, detail=f"Không thể xóa: Còn {count} nhân viên trong phòng.")

        db_mysql.execute(text("DELETE FROM departments WHERE DepartmentID = :id"), {"id": id})
        db_sql.execute(text("DELETE FROM Departments WHERE DepartmentID = :id"), {"id": id})
        
        db_sql.commit(); db_mysql.commit()
        return {"message": "Đã xóa phòng ban"}
    except HTTPException as he: raise he
    except Exception as e:
        db_sql.rollback(); db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# ==========================================
# 5. QUẢN LÝ CHỨC VỤ (JOBS / POSITIONS)
# ==========================================

@app.get("/api/positions")
def get_positions(db: Session = Depends(get_sql_db)):
    """Lấy danh sách chức vụ"""
    result = db.execute(text("SELECT JobID, JobTitle, MinSalary, MaxSalary FROM Jobs")).fetchall()
    return [
        {
            "id": r.JobID, 
            "title": r.JobTitle, 
            "min_salary": r.MinSalary, 
            "max_salary": r.MaxSalary
        } for r in result
    ]

@app.post("/api/positions")
def create_position(req: JobRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Tạo chức vụ mới"""
    try:
        # SQL Server
        sql = text("""
            INSERT INTO Jobs (JobTitle, MinSalary, MaxSalary) 
            OUTPUT INSERTED.JobID 
            VALUES (:t, :min, :max)
        """)
        new_id = db_sql.execute(sql, {"t": req.JobTitle, "min": req.MinSalary, "max": req.MaxSalary}).fetchone()[0]

        # MySQL
        mysql = text("INSERT INTO positions (PositionID, PositionName) VALUES (:id, :name)")
        db_mysql.execute(mysql, {"id": new_id, "name": req.JobTitle})

        db_sql.commit(); db_mysql.commit()
        return {"message": "Tạo chức vụ thành công", "id": new_id}
    except Exception as e:
        db_sql.rollback(); db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/positions/{id}")
def update_position(id: int, req: JobRequest, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Cập nhật chức vụ"""
    try:
        db_sql.execute(text("UPDATE Jobs SET JobTitle=:t, MinSalary=:min, MaxSalary=:max WHERE JobID=:id"), 
                       {"t": req.JobTitle, "min": req.MinSalary, "max": req.MaxSalary, "id": id})
        
        db_mysql.execute(text("UPDATE positions SET PositionName=:name WHERE PositionID=:id"), 
                         {"name": req.JobTitle, "id": id})
        
        db_sql.commit(); db_mysql.commit()
        return {"message": "Cập nhật thành công"}
    except Exception as e:
        db_sql.rollback(); db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/positions/{id}")
def delete_position(id: int, db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Xóa chức vụ"""
    try:
        count = db_sql.execute(text("SELECT COUNT(*) FROM Applicants WHERE JobID = :id"), {"id": id}).scalar()
        if count > 0:
            raise HTTPException(status_code=400, detail=f"Không thể xóa: Có {count} hồ sơ đang dùng chức vụ này.")

        db_mysql.execute(text("DELETE FROM positions WHERE PositionID = :id"), {"id": id})
        db_sql.execute(text("DELETE FROM Jobs WHERE JobID = :id"), {"id": id})
        
        db_sql.commit(); db_mysql.commit()
        return {"message": "Đã xóa chức vụ"}
    except HTTPException as he: raise he
    except Exception as e:
        db_sql.rollback(); db_mysql.rollback()
        raise HTTPException(status_code=500, detail=str(e))

# ==========================================
# 6. BẢNG LƯƠNG & CHẤM CÔNG (PAYROLL)
# ==========================================

@app.get("/api/payroll")
def get_payroll(db: Session = Depends(get_sql_db)):
    """Lấy bảng lương từ SQL Server"""
    query = text("""
        SELECT p.PayrollID, (a.LastName + ' ' + a.FirstName) AS FullName, d.DepartmentName,
               p.BaseSalary, p.Bonus, p.Deductions, 
               (p.BaseSalary + p.Bonus - p.Deductions) AS NetSalary, 
               p.PayDate
        FROM Payroll p
        JOIN Employees e ON p.EmployeeID = e.EmployeeID
        JOIN Applicants a ON e.ApplicantID = a.ApplicantID
        JOIN Departments d ON e.DepartmentID = d.DepartmentID
        ORDER BY p.PayDate DESC
    """)
    result = db.execute(query).fetchall()
    return [
        {
            "id": r.PayrollID, "name": r.FullName, "dept": r.DepartmentName, 
            "base": r.BaseSalary, "bonus": r.Bonus, "deduct": r.Deductions, 
            "net": r.NetSalary, "month": str(r.PayDate), "status": "Paid"
        } for r in result
    ]

@app.get("/api/payroll/export")
def export_payroll(db: Session = Depends(get_sql_db)):
    """Xuất Excel Bảng Lương"""
    try:
        records = db.execute(text("""
            SELECT e.EmployeeID, (a.LastName + ' ' + a.FirstName) AS FullName, d.DepartmentName,
                   p.BaseSalary, p.Bonus, p.Deductions, (p.BaseSalary + p.Bonus - p.Deductions) AS NetSalary, p.PayDate
            FROM Payroll p
            JOIN Employees e ON p.EmployeeID = e.EmployeeID
            JOIN Applicants a ON e.ApplicantID = a.ApplicantID
            JOIN Departments d ON e.DepartmentID = d.DepartmentID
        """)).fetchall()
        
        data = [{
            "Mã NV": r.EmployeeID, "Họ tên": r.FullName, "Phòng": r.DepartmentName,
            "Lương CB": r.BaseSalary, "Thưởng": r.Bonus, "Khấu trừ": r.Deductions,
            "Thực Lãnh": r.NetSalary, "Ngày Chi": str(r.PayDate)
        } for r in records]
        
        df = pd.DataFrame(data)
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Payroll')
        output.seek(0)
        
        filename = f"Payroll_{datetime.now().strftime('%Y%m%d')}.xlsx"
        headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
        return StreamingResponse(output, headers=headers, media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    except Exception as e:
        print(e)
        raise HTTPException(status_code=500, detail="Lỗi xuất Excel")

@app.post("/api/payroll/calculate")
def calculate_payroll(db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Tính lương tự động (Logic phức tạp nhất)"""
    try:
        # Giả sử tính cho tháng 10/2025
        target_month = '2025-10-01' 
        
        # 1. Lấy dữ liệu chấm công từ MySQL
        atts = db_mysql.execute(text("SELECT EmployeeID, WorkDays, AbsentDays FROM attendance WHERE AttendanceMonth = :m"), {"m": target_month}).fetchall()
        
        count = 0
        STANDARD_DAYS = 22
        
        for att in atts:
            # 2. Lấy thông tin lương hiện tại từ SQL Server
            pay = db_sql.execute(text("SELECT BaseSalary, Bonus FROM Payroll WHERE EmployeeID=:id AND PayDate=:m"), 
                                 {"id": att.EmployeeID, "m": target_month}).fetchone()
            
            if pay:
                base = float(pay.BaseSalary)
                bonus = float(pay.Bonus or 0)
                
                # 3. Tính toán
                daily_wage = base / STANDARD_DAYS
                deduction = round(daily_wage * att.AbsentDays, 2)
                net_salary = round((daily_wage * att.WorkDays) + bonus, 2)
                
                # 4. Update SQL Server (Cột Deductions)
                db_sql.execute(text("UPDATE Payroll SET Deductions=:d WHERE EmployeeID=:id AND PayDate=:m"), 
                               {"d": deduction, "id": att.EmployeeID, "m": target_month})
                
                # 5. Update MySQL (Cột Deductions & NetSalary)
                db_mysql.execute(text("UPDATE salaries SET Deductions=:d, NetSalary=:n WHERE EmployeeID=:id AND SalaryMonth=:m"), 
                                 {"d": deduction, "n": net_salary, "id": att.EmployeeID, "m": target_month})
                
                count += 1
        
        db_sql.commit(); db_mysql.commit()
        return {"message": f"Đã tính lương cho {count} nhân viên", "count": count}
    except Exception as e:
        db_sql.rollback(); db_mysql.rollback()
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/attendance")
def get_attendance(db: Session = Depends(get_mysql_db)):
    """Lấy dữ liệu chấm công từ MySQL"""
    query = text("""
        SELECT a.AttendanceID, e.FullName, a.WorkDays, a.AbsentDays, a.LeaveDays, a.AttendanceMonth 
        FROM attendance a 
        JOIN employees e ON a.EmployeeID = e.EmployeeID 
        ORDER BY a.AttendanceMonth DESC
    """)
    result = db.execute(query).fetchall()
    return [
        {
            "id": r.AttendanceID, 
            "name": r.FullName, 
            "work_days": r.WorkDays, 
            "absent_days": r.AbsentDays, 
            "leave_days": r.LeaveDays, 
            "month": str(r.AttendanceMonth), 
            "status": "Warning" if r.AbsentDays > 2 else "Good"
        } for r in result
    ]

# ==========================================
# 7. DASHBOARD & REPORTS
# ==========================================

@app.get("/api/dashboard")
def get_dashboard_stats(db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Thống kê tổng quan cho Dashboard"""
    emp_count = db_sql.execute(text("SELECT COUNT(*) FROM Employees")).scalar()
    dept_count = db_sql.execute(text("SELECT COUNT(*) FROM Departments")).scalar()
    total_salary = db_mysql.execute(text("SELECT SUM(NetSalary) FROM salaries")).scalar() or 0
    
    # Tính tỷ lệ chuyên cần
    att_stats = db_mysql.execute(text("SELECT SUM(WorkDays), SUM(AbsentDays) FROM attendance")).fetchone()
    total_work = att_stats[0] or 0
    total_absent = att_stats[1] or 0
    total_days = total_work + total_absent
    rate = round((total_work / total_days * 100), 1) if total_days > 0 else 0
    
    return {
        "total_employees": emp_count,
        "total_departments": dept_count,
        "total_salary": total_salary,
        "attendance_rate": rate
    }

@app.get("/api/reports")
def get_reports(db_sql: Session = Depends(get_sql_db), db_mysql: Session = Depends(get_mysql_db)):
    """Dữ liệu cho biểu đồ"""
    # 1. Xu hướng lương (MySQL)
    sal_trend = db_mysql.execute(text("SELECT SalaryMonth, SUM(NetSalary) as Total FROM salaries GROUP BY SalaryMonth LIMIT 6")).fetchall()
    chart_salary = [{"name": f"Tháng {r.SalaryMonth.month}", "total": float(r.Total)} for r in sal_trend]
    
    # 2. Cơ cấu nhân sự (SQL Server)
    dept_stats = db_sql.execute(text("SELECT d.DepartmentName, COUNT(e.EmployeeID) as Cnt FROM Departments d LEFT JOIN Employees e ON d.DepartmentID = e.DepartmentID GROUP BY d.DepartmentName")).fetchall()
    chart_dept = [{"name": r.DepartmentName, "value": r.Cnt} for r in dept_stats]
    
    # 3. Tỷ lệ chấm công (MySQL)
    att_stats = db_mysql.execute(text("SELECT SUM(WorkDays) as W, SUM(AbsentDays) as A, SUM(LeaveDays) as L FROM attendance")).fetchone()
    
    return {
        "salary_trend": chart_salary,
        "dept_structure": chart_dept,
        "attendance_ratio": [
            {"name": "Đi làm", "value": int(att_stats.W or 0)}, 
            {"name": "Nghỉ/Vắng", "value": int(att_stats.A or 0) + int(att_stats.L or 0)}
        ]
    }

# 18. API XUẤT BÁO CÁO CHẤM CÔNG (Có lọc theo tháng)
@app.get("/api/attendance/export")
def export_attendance(month: Optional[str] = None, db: Session = Depends(get_mysql_db)):
    """Xuất file Excel báo cáo chấm công (Nguồn: MySQL)"""
    try:
        if not month:
            # Nếu không chọn tháng, lấy tháng gần nhất trong DB
            month_filter = db.execute(text("SELECT MAX(AttendanceMonth) FROM attendance")).scalar()
        else:
            # Format lại tháng (ví dụ: '2025-10-01')
            # LƯU Ý: Frontend sẽ gửi chuỗi ISO, Backend cần xử lý nếu cần
            month_filter = f"{month}-01" if len(month) == 7 else month # Giả sử nhận YYYY-MM

        query = text("""
            SELECT 
                a.AttendanceID, 
                e.FullName, 
                a.WorkDays, 
                a.AbsentDays, 
                a.LeaveDays, 
                a.AttendanceMonth
            FROM attendance a
            JOIN employees e ON a.EmployeeID = e.EmployeeID
            WHERE a.AttendanceMonth = :month
            ORDER BY e.FullName
        """)
        records = db.execute(query, {"month": month_filter}).fetchall()
        
        if not records:
            raise HTTPException(status_code=404, detail="Không tìm thấy dữ liệu chấm công cho tháng này.")

        data = []
        for r in records:
            data.append({
                "Mã NV": r.AttendanceID,
                "Họ tên": r.FullName,
                "Ngày Công": r.WorkDays,
                "Nghỉ Phép (Có lương)": r.LeaveDays,
                "Vắng (Không phép)": r.AbsentDays,
                "Kỳ Chấm Công": str(r.AttendanceMonth)
            })
        
        df = pd.DataFrame(data)
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name=f'Attendance_{month_filter[:7]}')
        output.seek(0)
        
        filename = f"BaoCaoChamCong_{month_filter[:7].replace('-', '_')}.xlsx"
        headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
        return StreamingResponse(output, headers=headers, media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    
    except HTTPException as he:
        raise he
    except Exception as e:
        print(f"Lỗi Export Attendance: {e}")
        raise HTTPException(status_code=500, detail="Lỗi khi tạo báo cáo chấm công.")
    
# ==========================================
# 8. API BÁO CÁO (REPORTS)
# ==========================================

@app.post("/api/reports/export_docx")
def export_reports_to_docx(req_data: List[dict]):
    """
    Xuất báo cáo tổng hợp ra định dạng DOCX.
    (Đã sửa lỗi định dạng số float)
    """
    print(f"--- ĐANG TẠO BÁO CÁO DOCX với {len(req_data)} mục ---")
    
    document = Document()
    document.add_heading('BÁO CÁO TỔNG HỢP HR DASHBOARD', 0)
    document.add_paragraph(f'Ngày báo cáo: {datetime.now().strftime("%d/%m/%Y")}')
    document.add_paragraph('Báo cáo này tổng hợp các số liệu chính của công ty:')
    
    try:
        for i, item in enumerate(req_data):
            if not item.get("data") or len(item["data"]) == 0:
                document.add_heading(f'{i+1}. {item["title"]} (KHÔNG CÓ DỮ LIỆU)', level=1)
                continue

            document.add_heading(f'{i+1}. {item["title"]}', level=1)
            document.add_paragraph(item["description"])
            
            document.add_paragraph("Chi tiết dữ liệu thô (Raw Data):")
            
            table = document.add_table(rows=1, cols=2)
            table.style = 'Table Grid'
            hdr_cells = table.rows[0].cells
            hdr_cells[0].text = 'Phân loại'
            hdr_cells[1].text = 'Giá trị'
            
            for row_data in item["data"]:
                row_cells = table.add_row().cells
                
                name_key = row_data.get("name", "N/A")
                value_key = row_data.get("value") # Thường là số lượng (int/float)
                total_key = row_data.get("total") # Thường là chi phí (float)
                
                final_value = ""
                
                # SỬA LỖI ĐỊNH DẠNG SỐ (Sử dụng format của Python)
                if value_key is not None:
                    # Định dạng số nguyên (ví dụ: 1500)
                    final_value = f"{int(value_key):,} (Số lượng/Ngày công)".replace(",", ".")
                elif total_key is not None:
                    # Định dạng tiền tệ với 2 số thập phân (ví dụ: $10,500.50)
                    final_value = f"${total_key:,.2f} (Chi phí)".replace(",", "X").replace(".", ",").replace("X", ".")
                # -----------------------------------------------------------------------

                row_cells[0].text = str(name_key)
                row_cells[1].text = final_value
            
            document.add_page_break()

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Lỗi xử lý DOCX: {e}")

    # ... (Phần lưu file DOCX giữ nguyên) ...
    doc_io = io.BytesIO()
    document.save(doc_io)
    doc_io.seek(0)

    filename = f"BaoCao_HRD_{datetime.now().strftime('%Y%m%d_%H%M%S')}.docx"
    
    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "Access-Control-Expose-Headers": "Content-Disposition"
    }

    return StreamingResponse(
        doc_io,
        headers=headers,
        media_type='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )

# --- RUN SERVER ---
if __name__ == "__main__":
    import uvicorn
    # Chạy trên port 8000
    uvicorn.run(app, host="0.0.0.0", port=8000)
