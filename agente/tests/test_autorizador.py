import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

import autorizador

ARN = "arn:aws:execute-api:us-east-1:123:abc/prod/$connect"


@pytest.fixture
def chave(monkeypatch):
    monkeypatch.setenv("COGNITO_REGION", "us-east-1")
    monkeypatch.setenv("COGNITO_USER_POOL_ID", "us-east-1_TESTE")
    monkeypatch.setenv("COGNITO_CLIENT_ID", "cliente-teste")
    privada = rsa.generate_private_key(public_exponent=65537, key_size=2048)

    class ChaveFalsa:
        key = privada.public_key()

    class JwksFalso:
        def get_signing_key_from_jwt(self, token):
            return ChaveFalsa()

    monkeypatch.setattr(autorizador, "cliente_jwks", lambda: JwksFalso())
    return privada


def token(privada, **extra):
    agora = int(time.time())
    claims = {
        "sub": "user-1",
        "email": "ana@exemplo.edu",
        "aud": "cliente-teste",
        "iss": "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_TESTE",
        "token_use": "id",
        "iat": agora,
        "exp": agora + 3600,
        **extra,
    }
    return jwt.encode(claims, privada, algorithm="RS256")


def evento(tok):
    return {"queryStringParameters": {"token": tok}, "methodArn": ARN}


def efeito(resposta):
    return resposta["policyDocument"]["Statement"][0]["Effect"]


def test_aceita_id_token_valido(chave):
    r = autorizador.handler(evento(token(chave)))
    assert efeito(r) == "Allow"
    assert r["context"] == {"sub": "user-1", "email": "ana@exemplo.edu"}


@pytest.mark.parametrize(
    "extra",
    [
        {"exp": int(time.time()) - 10},
        {"aud": "outro-cliente"},
        {"iss": "https://evil.example"},
        {"token_use": "access"},
    ],
)
def test_recusa_tokens_invalidos(chave, extra):
    assert efeito(autorizador.handler(evento(token(chave, **extra)))) == "Deny"


def test_recusa_sem_token(chave):
    assert efeito(autorizador.handler({"methodArn": ARN})) == "Deny"
