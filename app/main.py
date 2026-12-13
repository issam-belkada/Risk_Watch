import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import RedirectResponse, JSONResponse

from app.ml import modele as registre
from app.routers import auth, clients, factures, scores, users, dashboard

from fastapi.middleware.cors import CORSMiddleware

from app.config import settings

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("app")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.modele = registre.charger()
    if app.state.modele is None:
        logger.warning("Aucun modèle trouvé : lance python -m scripts.entrainer_modele")
    else:
        logger.info(
            "Modèle chargé (entraîné le %s)", app.state.modele.metriques.get("entraine_le")
        )
    yield


app = FastAPI(title="RiskWatch", version="0.1.0", lifespan=lifespan)

@app.middleware("http")
async def verifier_origine(request: Request, call_next):
    methodes_modificatrices = {"POST", "PUT", "PATCH", "DELETE"}

    if request.method in methodes_modificatrices:
        origin = request.headers.get("origin")

        if origin not in settings.cors_origins:
            return JSONResponse(
                status_code=403,
                content={"detail": "Origine de requête non autorisée"},
            )

    return await call_next(request)

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(clients.router)
app.include_router(factures.router)
app.include_router(scores.router)
app.include_router(dashboard.router)


@app.get("/", include_in_schema=False)
def accueil():
    return RedirectResponse(url="/redoc")

@app.get("/health", tags=["Santé"])
def health():
    return {"status": "ok"}