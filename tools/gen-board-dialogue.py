"""Writes content/dialogues/d_board.json from content/calder_secret: one "Take it to heart" choice per secret,
shown while it is pinned and the player has no memory of it (R36). Run it again after adding secrets."""
import glob, json, os, sys
root = sys.argv[1] if len(sys.argv) > 1 else '.'
NS = 'last-day-of-calder'
choices = [{'text': 'Read the board.', 'do': [{'run': 'open_board'}]}]
for path in sorted(glob.glob(os.path.join(root, 'content/calder_secret/*.json'))):
    sid = os.path.basename(path)[:-5]
    s = json.load(open(path))
    choices.append({
        'text': f"Take it to heart: {s['board']}",
        'if': [{'check': 'pinned', 'args': {'secret': sid}}, {'flag': f'memory.{sid}', 'min': 1, 'not': True}],
        'do': [{'run': 'hear', 'args': {'secret': sid}}],
        'to': 'board',
    })
choices.append({'text': 'Step away.'})
d = {
    'speaker': "The Wakers' Board",
    'start': 'board',
    'nodes': {'board': {'text': 'Chalk on slate, in a dozen hands: names, hours, places. Some of it is in your own writing, though you never wrote it.', 'choices': choices}},
}
with open(os.path.join(root, 'content/dialogues/d_board.json'), 'w') as f:
    json.dump(d, f, indent=2)
    f.write('\n')
