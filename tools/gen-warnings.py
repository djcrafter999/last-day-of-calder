#!/usr/bin/env python3
"""Writes the warning choice (R29) into every warnable townsperson's dialogue,
and the finale helper choice (R30) into the helpers' (Hal, the twins, Maren).

Re-runnable: it replaces earlier warning choices and nodes. Every opening of a dialogue
gets the choice, so a townsperson can be warned at any stop. Run from the game folder, then
write the greetings again, which copy the openings:
    python3 tools/gen-warnings.py && python3 tools/gen-greetings.py
"""
import json
from pathlib import Path

NS = 'last-day-of-calder:'
PLACEHOLDER = "There'll be water tonight. Will you come up Rookery Hill at seven?"
ASK = 'Go up Rookery Hill at seven. Please.'

# npc: (needs: ('memory', secret) or ('sorrow', sN), yes line, not-yet line)
WARN = {
    'hal': (('sorrow', 's1'), "The sluices are open and the debt's torn. Aye. Up the hill, the lot of us.", "Up the hill? With a mill to run and Pryce's paper on my bench? Not today."),
    'ned': (('sorrow', 's2'), "You saved that letter. If you say hill, it's hill.", "I've a message to run. Messages don't wait for hills."),
    'maren': (('sorrow', 's3'), "I'll bring the lamp. Tobin would want it lit where folk can see it.", "I keep my lamp in my window. That's where he'll look for it."),
    'bram': (('sorrow', 's4'), "Bess and I'll bring the cart. Room for the old ones on the back.", "Ask my sister. She's the one who decides things, apparently."),
    'bess': (('sorrow', 's4'), "Bram's already loading the cart. We go together or not at all.", "Ask my brother. He's the one who knows everything, apparently."),
    'osric': (('sorrow', 's5'), "I owe them that much. I'll walk at the front where they can see me.", "Rookery Hill? The weir's sound. I've the paperwork to prove it."),
    'pip': (('sorrow', 's6'), "I'll race you! No. I'll walk. With Mum. But fast.", "Mum says not to go anywhere with people I've only just met."),
    'wren': (('sorrow', 's7'), "I'm not leaving. So I'd best stay alive, hadn't I? Up the hill.", "Up the hill? I'll be on the ferry by then."),
    'tamsin': (('memory', 'farewell_note'), "You know about the note, so you know more than most. I'll bring the bread.", "Leave my inn on a feeling? Give me a reason, love, not a feeling."),
    'pryce': (('memory', 'false_date'), "You know about the seal. ...Very well. I'll come. Keep that to yourself.", "Paper is paper. And a hill is a hill. Good day."),
    'ada': (('memory', 'cat_in_loft'), "You found Biscuit once. I'll trust you with the rest of me.", "The post office closes at six and opens at six. Hills don't come into it."),
    'lettice': (('memory', 'hymn_sheet'), "The choir will sing on the hill, then. Alto line and all.", "I've a choir to keep. Unless you've something better than a feeling."),
    'gideon': (('memory', 'tobin_last_crossing'), "You know about Tobin's crossing. Then you know I've seen the river turn. I'll come.", "Last ferry's at seven. I'll be on the water, where I belong."),
    'moll': (('memory', 'sedge_wager'), "You know what Sedge bet me. Fine. Drinks are on the hill tonight.", "And leave the Pike to the river? Not without a better tale than that."),
    'sedge': (('memory', 'rhyme_clock'), "The clock's rhyme, you heard it. Then up we go, before the water reads the hour.", "Sedge goes where the rhymes go. Sing me the clock one first."),
}


# npc: (sorrow, mark, the ask, yes line)
HELP = {
    'hal': ('s1', 'sluice_wheel', 'Will you hold the sluice wheel at half past seven?', "I'll keep the sluices open to the last turn. That's minutes for the town."),
    'bram': ('s4', 'bridge_mid', 'Will you hold the Old Bridge at half past seven?', "The cart'll stand on the bridge till Low Town's across. Bess'll shout them over."),
    'bess': ('s4', 'bridge_mid', 'Will you hold the Old Bridge at half past seven?', "We'll hold the bridge, Bram and me. Nobody's left on the wrong side."),
    'maren': ('s3', 'hill_gate', 'Will you hold the hill gate at half past seven?', "The lamp will be at the gate. They'll see the way up by it."),
}
HELP_ASKS = {h[2] for h in HELP.values()}


def need(cond):
    kind, what = cond
    if kind == 'sorrow':
        return {'check': 'mended', 'args': {'sorrow': what}}
    return {'flag': f'memory.{what}', 'min': 1}


def unneed(cond):
    return {**need(cond), 'not': True}


root = Path('content/dialogues')
for name, (cond, yes, no) in WARN.items():
    path = root / f'd_{name}.json'
    d = json.loads(path.read_text())
    base = [{'check': 'mended', 'args': {'sorrow': 's5'}}, {'check': 'hour', 'args': {'from': '06:00', 'to': '19:00'}}, {'check': 'warned', 'args': {'npc': name}, 'not': True}]
    helper = []
    if name in HELP:
        sorrow, place, ask, _ = HELP[name]
        helper = [{'text': ask, 'if': [{'quest': NS + 'the_last_bell', 'is': 'active'}, {'check': 'mended', 'args': {'sorrow': sorrow}},
                                        {'check': 'hour', 'args': {'from': '06:00', 'to': '18:00'}}, {'check': 'helper_free', 'args': {'place': place}}],
                   'do': [{'run': 'ask_helper', 'args': {'npc': name, 'place': place}}], 'to': 'helper_ok'}]
    ok = {'text': ASK, 'if': base + [need(cond)], 'do': [{'run': 'warn', 'args': {'npc': name}}], 'to': 'warn_ok'}
    refuse = {'text': ASK, 'if': base + [unneed(cond)], 'to': 'warn_no'}
    openings = {e['to'] for e in d['start']} if isinstance(d['start'], list) else {d['start']}
    for key, node in d['nodes'].items():
        ch = node.get('choices', [])
        if key in openings and not any(c['text'] in (PLACEHOLDER, ASK) for c in ch):
            leave = next((i for i, c in enumerate(ch) if c['text'] == 'Goodbye.'), None)
            if leave is None:
                ch = ch + [{'text': 'Goodbye.'}]
                leave = len(ch) - 1
            ch = ch[:leave] + [{'text': ASK}] + ch[leave:]
        at = next((i for i, c in enumerate(ch) if c['text'] in (PLACEHOLDER, ASK)), None)
        if at is None:
            continue
        ch = [c for c in ch if c['text'] not in (PLACEHOLDER, ASK) and c['text'] not in HELP_ASKS]
        node['choices'] = ch[:at] + [ok, refuse] + helper + ch[at:]
    d['nodes'].pop('warn_soon', None)
    d['nodes']['warn_ok'] = {'text': yes}
    d['nodes']['warn_no'] = {'text': no}
    if name in HELP:
        d['nodes']['helper_ok'] = {'text': HELP[name][3]}
    path.write_text(json.dumps(d, indent=2, ensure_ascii=False) + '\n')

# Elias is not warned (he rings the bell): drop the placeholder from his dialogue.
path = root / 'd_elias.json'
d = json.loads(path.read_text())
for node in d['nodes'].values():
    if 'choices' in node:
        node['choices'] = [c for c in node['choices'] if c['text'] != PLACEHOLDER]
d['nodes'].pop('warn_soon', None)
path.write_text(json.dumps(d, indent=2, ensure_ascii=False) + '\n')
print('warnings written for', len(WARN), 'townsfolk')
