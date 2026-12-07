"""Restore byte-identical images from the pinned archives used for the import."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from json import loads
from pathlib import Path
from tempfile import NamedTemporaryFile
from time import sleep
from urllib.error import URLError
from urllib.request import urlopen

SCRIPT_DIR = Path(__file__).resolve().parent
MEDIA = SCRIPT_DIR.parent / 'public/media'
MANIFEST = loads((SCRIPT_DIR / 'pages-media.json').read_text())


def download(url):
    for attempt in range(3):
        try:
            with urlopen(url, timeout=60) as response:
                return response.read()
        except (URLError, TimeoutError):
            if attempt == 2:
                raise
            sleep(2 ** attempt)


def restore(archive):
    directory = MEDIA / archive['issue']
    missing = [(directory / name, span) for name, span in archive['files'].items()
               if not (directory / name).is_file()]
    if not missing:
        return 0

    data = download(archive.get('root', MANIFEST['root']) + archive['path'])
    if sha256(data).hexdigest() != archive['sha256']:
        raise ValueError(f"Source archive checksum mismatch for {archive['issue']}")

    directory.mkdir(parents=True, exist_ok=True)
    for target, (start, length) in missing:
        if start < 0 or length <= 0 or start + length > len(data):
            raise ValueError(f'Invalid image range for {target.name}')
        with NamedTemporaryFile(dir=directory, delete=False) as file:
            pending = Path(file.name)
            try:
                file.write(data[start:start + length])
                file.close()
                pending.replace(target)
            finally:
                pending.unlink(missing_ok=True)
    return len(missing)


if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=6) as pool:
        count = sum(pool.map(restore, MANIFEST['archives']))
    if count:
        print(f'Restored {count} original images from checksum-verified archives')
