import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from app.routes import (
    auth,
    surplus,
    customers,
    restaurants,
    orders,
    payment,
    chat,
    checkout,
    restaurant_dashboard,
    restaurant_account,
)


app = FastAPI(
    title="FreshLoop API"
)


cors_origins_env = os.getenv(
    "CORS_ORIGINS",
    "",
)

cors_origins = [
    origin.strip()
    for origin in cors_origins_env.split(",")
    if origin.strip()
]

cors_origins.extend(
    [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
)

cors_origins = list(set(cors_origins))


app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router)
app.include_router(surplus.router)
app.include_router(customers.router)
app.include_router(restaurants.router)
app.include_router(orders.router)
app.include_router(payment.router)
app.include_router(chat.router)
app.include_router(checkout.router)
app.include_router(restaurant_dashboard.router)
app.include_router(restaurant_account.router)


@app.get("/")
def root():
    return {
        "message": "FreshLoop backend is running"
    }
