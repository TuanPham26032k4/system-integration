from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# --- 1. CẤU HÌNH SQL SERVER (Cho Nhân sự) ---
# LƯU Ý: Thay đổi password và server cho đúng máy bạn
SQLALCHEMY_DATABASE_URL_SQL = "mssql+pyodbc://sa:tuan0353@localhost/HUMAN_2025_2?driver=ODBC+Driver+17+for+SQL+Server"

engine_sql = create_engine(SQLALCHEMY_DATABASE_URL_SQL)
SessionLocalSql = sessionmaker(autocommit=False, autoflush=False, bind=engine_sql)

# --- 2. CẤU HÌNH MYSQL (Cho Lương/Chấm công) ---
# LƯU Ý: Thay đổi password và port cho đúng máy bạn
SQLALCHEMY_DATABASE_URL_MYSQL = "mysql+pymysql://root:tuan0353@localhost:3306/payroll_2"

engine_mysql = create_engine(SQLALCHEMY_DATABASE_URL_MYSQL)
SessionLocalMysql = sessionmaker(autocommit=False, autoflush=False, bind=engine_mysql)

Base = declarative_base()

# --- 3. CÁC HÀM DEPENDENCY ---

# Tên hàm đúng là get_sql_db
def get_sql_db():
    db = SessionLocalSql()
    try:
        yield db
    finally:
        db.close()

# Tên hàm đúng là get_mysql_db
def get_mysql_db():
    db = SessionLocalMysql()
    try:
        yield db
    finally:
        db.close()