#!/usr/bin/env python3
"""Build the small client root index for MAQAM roots absent from QAC."""
import argparse
import json
import re
import sqlite3
import unicodedata


def normalize_root(value):
    value = unicodedata.normalize('NFD', value)
    value = ''.join(char for char in value if unicodedata.category(char) != 'Mn')
    return value.translate(str.maketrans({'آ': 'ا', 'أ': 'ا', 'إ': 'ا', 'ٱ': 'ا', 'ى': 'ي'}))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('maqam_db')
    parser.add_argument('qac_roots_json')
    parser.add_argument('output_json')
    args = parser.parse_args()

    with open(args.qac_roots_json, encoding='utf-8') as source:
        qac_roots = {normalize_root(root['rootArabicJoined']) for root in json.load(source)}

    db = sqlite3.connect(f'file:{args.maqam_db}?mode=ro', uri=True)
    stats = {}
    for root, pos, count in db.execute(
        'SELECT root, pos, COUNT(*) FROM glosses WHERE root IS NOT NULL GROUP BY root, pos'
    ):
        letters = root.split('.')
        joined = ''.join(letters)
        key = normalize_root(joined)
        if key in qac_roots:
            continue
        entry = stats.setdefault(joined, {'totalOccurrences': 0, 'verbsCount': 0, 'nounsCount': 0})
        entry['totalOccurrences'] += count
        if pos.lower().startswith('verb'):
            entry['verbsCount'] += count
        elif pos.lower().startswith('noun'):
            entry['nounsCount'] += count
    db.close()

    roots = []
    for joined, entry in sorted(stats.items()):
        roots.append({
            'id': 'mq-' + '-'.join(f'{ord(char):x}' for char in joined),
            'rootArabic': ' '.join(joined),
            'rootArabicJoined': joined,
            **entry,
        })
    with open(args.output_json, 'w', encoding='utf-8') as output:
        json.dump(roots, output, ensure_ascii=False, separators=(',', ':'))
        output.write('\n')
    print(f'Wrote {len(roots)} MAQAM-only root index entries to {args.output_json}')


if __name__ == '__main__':
    main()
