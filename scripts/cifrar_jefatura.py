#!/usr/bin/env python3
"""Cifra el registro de Jefatura de Asesoría para la pestaña del visor.

El repositorio es público: aquí solo se guarda texto cifrado. Nunca suba la clave ni el registro sin cifrar.

  cifrar_jefatura.py claves          genera el par de llaves; muestra la clave de acceso UNA vez (no se guarda)
  cifrar_jefatura.py datos ARCHIVO   cifra el registro con la llave pública (no requiere la clave)

ARCHIVO: JSON con una lista de registros, o un registro {id, data} por línea.
Esquema: AES-256-GCM para el contenido, RSA-OAEP 3072 para la llave de sesión y PBKDF2-SHA256
(600.000 iteraciones) + AES-256-GCM para proteger la llave privada con la clave de acceso.
"""
import base64, datetime, gzip, json, os, secrets, sys
from pathlib import Path
from cryptography.hazmat.primitives import hashes, serialization as ser
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

DATA = Path(__file__).resolve().parent.parent / 'data'
CLAVE, REG = DATA / 'jefatura.clave.json', DATA / 'jefatura.enc.json'
ITER, ALFA = 600_000, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
b64 = lambda b: base64.b64encode(b).decode()
CAMPOS = ('hilo', 'fecha', 'tipo', 'materia', 'instruccion', 'responsables', 'plazo', 'plazoTxt', 'estado', 'alerta', 'nota', 'url', 'respuestas')


def claves():
    clave = '-'.join(''.join(secrets.choice(ALFA) for _ in range(4)) for _ in range(5))
    k = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    sal, iv = os.urandom(16), os.urandom(12)
    kek = PBKDF2HMAC(hashes.SHA256(), 32, sal, ITER).derive(clave.replace('-', '').encode())
    priv = k.private_bytes(ser.Encoding.DER, ser.PrivateFormat.PKCS8, ser.NoEncryption())
    pub = k.public_key().public_bytes(ser.Encoding.DER, ser.PublicFormat.SubjectPublicKeyInfo)
    CLAVE.write_text(json.dumps({'iter': ITER, 'sal': b64(sal), 'iv': b64(iv), 'privada': b64(AESGCM(kek).encrypt(iv, priv, None)), 'publica': b64(pub)}, indent=1) + '\n')
    print('Clave de acceso:', clave)


def datos(ruta):
    t = Path(ruta).read_text()
    filas = json.loads(t) if t.lstrip().startswith('[') else [json.loads(l) for l in t.splitlines() if l.strip()]
    regs = [{'id': f['id'], **{c: (f.get('data') or f).get(c) for c in CAMPOS}} for f in filas]
    cuerpo = gzip.compress(json.dumps({'corte': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'items': regs}, ensure_ascii=False).encode())
    pub = ser.load_der_public_key(base64.b64decode(json.loads(CLAVE.read_text())['publica']))
    k, iv = AESGCM.generate_key(256), os.urandom(12)
    oaep = padding.OAEP(padding.MGF1(hashes.SHA256()), hashes.SHA256(), None)
    REG.write_text(json.dumps({'k': b64(pub.encrypt(k, oaep)), 'iv': b64(iv), 'd': b64(AESGCM(k).encrypt(iv, cuerpo, None))}) + '\n')
    print(f'{len(regs)} registros cifrados en {REG.name}')


if __name__ == '__main__':
    if sys.argv[1:] == ['claves']: claves()
    elif len(sys.argv) == 3 and sys.argv[1] == 'datos': datos(sys.argv[2])
    else: sys.exit(__doc__)
