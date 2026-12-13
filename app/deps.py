import jwt
from dataclasses import dataclass
from fastapi import Depends, HTTPException, Query, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import User
from app.ml.modele import ModeleCharge

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def get_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    erreur = HTTPException(
        status_code=401,
        detail="Identifiants invalides ou token expiré",
    )

    token = request.cookies.get("access_token")

    if not token:
        raise erreur

    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.algorithm],
        )

        user_id = payload.get("sub")

        if not isinstance(user_id, str) or not user_id.isdecimal():
            raise erreur

        user = db.get(User, int(user_id))

    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise erreur

    if user is None:
        raise erreur

    return user


def exiger_role(*roles: str):
    def verifier(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=403, detail="Droits insuffisants")
        return user

    return verifier


@dataclass
class Pagination:
    limite: int
    decalage: int


def get_pagination(
    limite: int = Query(10, ge=1, le=100),
    decalage: int = Query(0, ge=0),
) -> Pagination:
    return Pagination(limite=limite, decalage=decalage)


def get_modele(request: Request) -> ModeleCharge:
    modele = request.app.state.modele
    if modele is None:
        raise HTTPException(
            status_code=503,
            detail="Aucun modèle disponible : lance python -m scripts.entrainer_modele",
        )
    return modele