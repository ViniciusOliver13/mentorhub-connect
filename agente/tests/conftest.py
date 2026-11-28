import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
# As Lambdas importam os módulos pelo nome (ex.: `import agente`), como no pacote do SAM.
sys.path.insert(0, str(RAIZ / "src" / "chat"))
sys.path.insert(0, str(RAIZ / "src" / "autorizador"))
