from fastapi import FastAPI
from datetime import datetime, timezone
# ========================================
# GOD WITH YOU - MACHINE LEARNING API
# ========================================

app = FastAPI(
    title="God_With_You_API",
    description="API phân tích cảm xúc và đánh giá mức độ phù hợp của câu Kinh Thánh.",
    version="1.0.0",
)

# ========================================
# 1. ROOT API
# Kiểm tra máy chủ đang hoạt động
# ========================================
@app.get("/")
def root():
    return{
        "status": "success",
        "message": "God With You ML API is running",
        "version": app.version
    }
# ========================================
# Kiểm tra sức khỏe máy chủ
# ========================================
@app.get("/health")
def root():
    return{
        "status": "healthy",
        "service": "God With You ML API",
         "timestamp": datetime.now(timezone.utc).isoformat()
    }