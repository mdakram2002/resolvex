import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import Role, User
from app.routes import assistant, auth, operations, requests
from app.security import hash_password

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("resolvex")


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    if settings.environment.lower() in {"prod", "production"} and settings.jwt_secret == "local-development-secret-change-before-deployment":
        raise RuntimeError("JWT_SECRET must be set to a unique secret before production startup")
    Base.metadata.create_all(bind=engine)
    if settings.bootstrap_admin_email and settings.bootstrap_admin_password:
        with SessionLocal() as db:
            email = settings.bootstrap_admin_email.lower()
            if not db.scalar(select(User).where(User.email == email)):
                db.add(User(
                    name="ResolveX Administrator",
                    email=email,
                    password_hash=hash_password(settings.bootstrap_admin_password),
                    role=Role.administrator,
                ))
                db.commit()
    yield


app = FastAPI(title="ResolveX Banking Automation API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def request_log(request: Request, call_next):
    response = await call_next(request)
    logger.info("%s %s %s", request.method, request.url.path, response.status_code)
    return response


@app.exception_handler(Exception)
async def unhandled_exception(_: Request, exc: Exception):
    logger.exception("Unhandled API error", exc_info=exc)
    return JSONResponse(status_code=500, content={"detail": "An unexpected server error occurred"})


@app.get("/health")
def health():
    return {"status": "ok", "service": "resolvex-api"}


for route in (auth.router, requests.router, assistant.router, operations.router):
    app.include_router(route, prefix="/api/v1")
