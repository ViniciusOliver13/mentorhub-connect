"""Authorizer REQUEST do `$connect`: valida o idToken do Cognito enviado em `?token=`."""

from __future__ import annotations

import logging
import os
from functools import lru_cache
from typing import Any

import jwt

logger = logging.getLogger()
logger.setLevel(logging.INFO)


def emissor() -> str:
    regiao = os.environ["COGNITO_REGION"]
    pool = os.environ["COGNITO_USER_POOL_ID"]
    return f"https://cognito-idp.{regiao}.amazonaws.com/{pool}"


@lru_cache(maxsize=1)
def cliente_jwks() -> jwt.PyJWKClient:
    return jwt.PyJWKClient(f"{emissor()}/.well-known/jwks.json", cache_keys=True)


def validar_token(token: str) -> dict[str, Any]:
    """Confere assinatura, emissor, público, expiração e se é um idToken."""
    chave = cliente_jwks().get_signing_key_from_jwt(token)
    claims = jwt.decode(
        token,
        chave.key,
        algorithms=["RS256"],
        audience=os.environ["COGNITO_CLIENT_ID"],
        issuer=emissor(),
        options={"require": ["exp", "iat", "sub"]},
    )
    if claims.get("token_use") != "id":
        raise jwt.InvalidTokenError("O token precisa ser um idToken.")
    return claims


def politica(principal: str, efeito: str, recurso: str, contexto: dict[str, str] | None = None):
    resposta: dict[str, Any] = {
        "principalId": principal,
        "policyDocument": {
            "Version": "2012-10-17",
            "Statement": [{"Action": "execute-api:Invoke", "Effect": efeito, "Resource": recurso}],
        },
    }
    if contexto:
        resposta["context"] = contexto
    return resposta


def handler(event: dict[str, Any], context: Any = None) -> dict[str, Any]:
    token = (event.get("queryStringParameters") or {}).get("token", "")
    recurso = event["methodArn"]
    try:
        claims = validar_token(token)
    except Exception as erro:  # noqa: BLE001
        logger.info("Conexão recusada: %s", type(erro).__name__)
        return politica("anonimo", "Deny", recurso)
    return politica(
        claims["sub"],
        "Allow",
        recurso,
        {"sub": claims["sub"], "email": str(claims.get("email", ""))},
    )
