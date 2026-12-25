#!/usr/bin/env python3
"""Writes each townsperson's greeting for every stop of their routine into their dialogue.

A dialogue node holds its text and its answers together, so a greeting is a
copy of the node that would have opened anyway (its base), with its own text
and the same answers and actions. Copies are named `<base>_g<n>`, and their
start entries ask for the hour and for the townsperson standing at the stop;
someone walking or sent elsewhere opens the base node.

Re-runnable: it drops the earlier copies first. So change an answer in the
base node, run tools/gen-warnings.py if a warning changed, then this, from
the game folder:
    python3 tools/gen-greetings.py
"""
import copy
import json
import re
from pathlib import Path

RANGE = 4  # tiles from the mark that count as standing there

# npc: (start entries left as they are: a scene opens there, not a greeting,
#       [(from, place, a mended sorrow it needs ('s1') or rules out ('!s1'), greeting)])
GREET = {
    'ada': (['search'], [
        ('08:00', 'post_office', None, "Letters in, letters out, and all of them wet this week. What can I do for you?"),
        ('13:00', 'square_well', None, "I'm not at my counter, so I'm not the post. I'm a woman eating an apple."),
        ('13:30', 'post_office', None, "Back to it. I was gone half an hour and they've all been in, I can tell."),
        ('14:45', 'post_office', None, "Afternoon sorting. Talk if you like, only I'll be counting."),
        ('18:00', 'inn_hall', None, "Tamsin's soup and a chair with arms. Ask me about stamps and I'll scream."),
        ('19:00', 'post_office', None, "I only came back for my shawl. And to check the door. And then to check it again."),
    ]),
    'bess': ([], [
        ('08:00', 'market_stalls', '!s4', "Forty yards of rope, and they want to sell me forty-one. What can I do for you?"),
        ('10:45', 'chapel', '!s4', "Bess Hollis. I come here for the quiet. It isn't working."),
        ('13:00', 'hollis_yard', '!s4', "Two carts in, one cart out, and a brother who won't speak to me. Quick, then."),
        ('15:30', 'chapel_steps', '!s4', "I sit here at four and wait for nothing. Habit."),
        ('17:00', 'tully_house', '!s4', "Maren likes a hand with the dishes, and I like not being at home. What is it?"),
        ('18:00', 'hollis_yard', '!s4', "Last of the harness. Then there's nothing left to do, and I don't care for that."),
        ('08:00', 'market_stalls', 's4', "Rope for him, ribbon for me. He says the ribbon's for the horse. We'll see."),
        ('10:45', 'chapel', 's4', "I still come for the quiet. It's working better."),
        ('13:00', 'hollis_yard', 's4', "Mind the loading plank. Bram's fixed it, so mind it twice."),
        ('17:00', 'tully_house', 's4', "I've brought Maren a loaf. Bram baked it, so I've brought her an apology as well."),
        ('18:00', 'hollis_yard', 's4', "Cart's greased, horse is willing. We'll be at the bridge by half six."),
        ('18:30', 'bridge_cart', 's4', "Bram has the reins, I have the say. Need a ride up the hill?"),
    ]),
    'bram': ([], [
        ('14:00', 'hollis_yard', '!s4', "Back to it. Loading's easier than thinking."),
        ('15:30', 'bridge_mid', '!s4', "Leave me be. I come here to watch the water and not think about her."),
        ('17:00', 'pike_settle', '!s4', "Sit down if you're buying. If you're talking, sit somewhere else."),
        ('12:00', 'pike_settle', 's4', "Just the half, and nothing on the table but my elbows. Bess counts my change now."),
        ('14:00', 'hollis_yard', 's4', "Bess lifts, I grumble. We've always been good at it."),
        ('15:30', 'hollis_yard', 's4', "Two hours' work, done in one. Don't tell her I said so."),
        ('18:30', 'bridge_cart', 's4', "Hop up if you're tired. Bess'll say there's no room. There's room."),
    ]),
    'elias': (['belfry_bell', 'dawn_mended'], [
        ('06:40', 'workshop_door', None, "You're in the doorway, and I'm late for the tower. Every morning, somebody's in the doorway."),
        ('06:50', 'belfry', None, "You shouldn't be up here. It's no place for visitors, and the rail's loose."),
        ('07:30', 'tower_ringing', None, "The bell? Nothing wrong with the bell. Go and look at something else."),
        ('15:00', 'tower_ringing', None, "Winding day. Eighty-one turns, and if you talk to me I have to start again."),
        ('18:00', 'workshop', None, "Sit anywhere there isn't a spring. I'm only tidying. An old man can tidy."),
        ('19:15', 'belfry', 's7', "I'll be up here when the bell's wanted tonight. It's time somebody was."),
        ('19:15', 'belfry', None, "I like to see the lamps come on. That's all. That's all I come up for."),
    ]),
    'gideon': ([], [
        ('10:45', 'ferry_landing', None, "Quiet runs, till evening. You get the odd goose."),
        ('14:30', 'ferry_landing', None, "Last ferry's at seven. Don't miss it. Or do. Up to you."),
        ('19:40', 'ferry_landing', None, "Last ferry's been. You've missed it, or it's missed you."),
    ]),
    'hal': (['sluice'], [
        ('06:00', 'mill_floor', None, "Morning. You're up before the flour. Nothing's ground yet, me included."),
        ('06:45', 'mill_yard', 's1', "Morning. I've a letter here, and for once I don't mind the look of it. Funny, that."),
        ('06:45', 'mill_yard', None, "Morning. Flour in the air, debt in the post. Not now, friend. I've a letter to read and no wish to read it."),
        ('07:30', 'mill_floor', 's1', "Come in, mind the sacks. I slept last night. Right through. Can't think why."),
        ('07:30', 'mill_floor', None, "Three hundred. Sorry. Talking to myself. What is it?"),
        ('10:00', 'sluice_wheel', 's1', "Ten o'clock, and she's open. Hear that? That's the river going somewhere else."),
        ('10:30', 'mill_floor', 's1', "She's running light with the sluices open. Half the flour, twice the peace."),
        ('13:00', 'mill_floor', None, "Afternoon grind. You'll have to shout. What is it?"),
        ('16:00', 'mill_yard', 's1', "Nobody's come about anything, all afternoon. I could get used to it."),
        ('16:00', 'mill_yard', None, "The sun's gone off the yard. I'd hoped to be further on by now."),
        ('16:45', 'sluice_wheel', 's1', "My father cut that wheel. He'd like to see it turning."),
        ('16:45', 'sluice_wheel', None, "My father cut that wheel. I keep it greased, and I keep it shut."),
        ('18:00', 'mill_yard', None, "Another day swept into a corner. What can I do for you?"),
        ('19:00', 'pike_corner', None, "That's the mill shut. Whatever it is, ask me slowly."),
    ]),
    'lettice': (['post'], [
        ('06:00', 'chapel', None, "You're early. So are the mice. The choir isn't."),
        ('06:50', 'chapel_yard', None, "Mind the roses. They've been through enough."),
        ('07:30', 'chapel', None, "Lettice Moor, choir mistress, for my sins. Mind the font, it leaks."),
        ('13:15', 'chapel', None, "The altos are a disgrace, and I've told them so. What is it you want?"),
        ('16:45', 'tower_base', 's6', "I come and look at it every evening. Listen to it, now. That's a town with its ears open."),
        ('16:45', 'tower_base', None, "I come and look at it every evening. Silly. It won't ring for looking."),
        ('18:00', 'chapel', None, "The choir's gone home, and it sounds better already. Come in, if you're coming."),
    ]),
    'maren': (['window', 'hill'], [
        ('06:00', 'tully_house', None, "You're early. Sit, if you can find the chair under the mending."),
        ('08:00', 'low_lane', None, "Sheets out, sheets in. It's a good lane for wind."),
        ('09:00', 'tully_house', None, "Come in, mind the step. Tea's stewed, but it's hot."),
        ('11:45', 'post_office', 's3', "I only came in for stamps, Ada. Fancy that. Only stamps."),
        ('11:45', 'post_office', None, "Nothing today, Ada? Nothing today, Maren. Same every day, and I ask anyway."),
        ('12:30', 'tully_house', None, "Back again, and the kettle's on. You'll have to take me as you find me."),
        ('18:00', 'tully_window', None, "The lamp's lit. He'll see it from the river. Don't you tell me he won't."),
        ('18:00', 'hill_gate', None, "Up the hill, lamp and all. It feels like the right place for it."),
    ]),
    'ned': (['mended_bridge','ferry','door','post','road','lane', 'bridge'], [
        ('06:15', 'workshop_door', None, "I'm early for Mr Marrow. He's never late, so I can't be."),
        ('14:00', 'post_office', 's2', "Second post. Funny how light the bag feels, some days."),
        ('17:00', 'pike_table', 's2', "I'm writing to Mother's doctor myself. He can have his money Friday week."),
        ('12:15', 'pike_table', '!s2', "I'm sitting down. You'll notice I'm not getting up."),
        ('14:00', 'post_office', '!s2', "Second post's thin. All bills, and one birthday."),
        ('17:00', 'pike_table', '!s2', "That's the round done. Nine miles, and only the one dog."),
    ]),
    'osric': (['well', 'window'], [
        ('08:45', 'weir_milestone', '!s5', "It's a public road. I'm the public. What do you want?"),
        ('09:30', 'warden_lodge', '!s5', "Reports. The county likes a report. Go and bother somebody with a smaller desk."),
        ('12:30', 'warden_lodge', '!s5', "I was resting my eyes. Whatever it is, the answer's no."),
        ('16:30', 'pike_bar', '!s5', "Drink's the only thing in this town that holds. Sit, or don't."),
        ('06:00', 'warden_lodge', 's5', "Up already. I find I can't lie in, these days."),
        ('08:00', 'weir_bank', 's5', "Don't stand there. It isn't safe, and I'd sooner say so."),
        ('08:45', 'weir_milestone', 's5', "I walk the road and look at the stones now. Somebody should have."),
        ('09:30', 'warden_lodge', 's5', "I'm writing it all down. What was paid, and where it went. It's a long page."),
        ('11:00', 'pike_window', 's5', "Same seat. I look at the river from it now, not the bridge."),
        ('12:30', 'warden_lodge', 's5', "I'll stand by the hill gate with the rest. It's the least of what I owe."),
        ('18:30', 'hill_gate', 's5', "Keep to the left, the rut's deep. I'm not going anywhere."),
    ]),
    'pip': (['millrace'], [
        ('06:00', 'chapel_yard', None, "Morning! I'm meant to be sweeping. This is sweeping."),
        ('12:00', 'tower_base', None, "I'm not waiting for anything. I just like the wall."),
        ('15:00', 'square', None, "I've been round the square eleven times. Twelve's the record. It's my record."),
        ('18:00', 'tower_base', 's6', "I'm going up in a bit. On my own feet! You can watch."),
        ('18:00', 'tower_base', None, "I'm not going up there. I'm just looking. Looking's allowed."),
        ('18:50', 'belfry', 's6', "Shh, I'm counting. You can't ring it early. That's the whole job."),
        ('19:00', 'belfry', 's6', "I rang it! Did you hear? The whole town heard! I'm going to ring it every night!"),
        ('19:15', 'tower_base', 's6', "Down again. My knees have gone to jam. Every rung, I did. Every one!"),
        ('19:15', 'chapel', '!s6', "Miss Moor says I sing like a gate. A good gate, she says."),
    ]),
    'pryce': (['yard'], [
        ('10:45', 'guild_office', None, "This is a private office. You'll find the public on the other side of the door."),
        ('11:45', 'pike_backroom', None, "You'll have mistaken the door. The bar is that way. Good day."),
        ('13:00', 'square', None, "One must be seen in the square. You may consider that you've seen me."),
        ('14:00', 'guild_hall', None, "If it's dues, the tray. If it's a grievance, also the tray."),
        ('16:00', 'mill_yard', None, "I was just leaving."),
        ('17:00', 'guild_hall', None, "I'm closing the books. They close very neatly."),
        ('19:00', 'pike_end', None, "The sherry is not sherry. I've made a note of it."),
    ]),
    'sedge': ([], [
        ('09:00', 'bridge_mid', None, "Sedge isn't fishing. Sedge is letting the fish think about it."),
        ('11:00', 'pike_end', None, "Buy Sedge a pint and he'll sing it twice. Don't, and he'll sing it once."),
        ('13:00', 'ferry_landing', None, "Gideon says there's no room for a man who won't pay. So Sedge sits on the rope."),
        ('14:45', 'low_lane', None, "Back on the lane. The stone's warm by now, and so's Sedge."),
        ('16:45', 'square_well', None, "Down the well there's a sky, same as up. Sedge has looked. It's darker."),
        ('18:45', 'rookery_path', None, "Old knees know the weather. Up the hill, every night."),
        ('19:40', 'rookery_hill', None, "Sit. You can see the whole of it from here. Sedge never likes this part."),
    ]),
    'tamsin': (['newcomer', 'remember'], [
        ('08:30', 'market_stalls', None, "Eggs, butter, and a word with the butcher. Go on, {player}, I can carry and talk."),
        ('10:00', 'inn_hall', None, "Back already? The board's where it was. So's the kettle."),
        ('17:00', 'inn_hall', None, "Evening, {player}. Get yourself somewhere high if the river's in a mood. It has been, all day."),
        ('19:00', 'inn_door', None, "Come and stand in the door a minute, {player}. It's a lovely light. It's always a lovely light."),
    ]),
    'wren': (['home', 'landing'], [
        ('06:00', 'workshop', 's7', "Morning. He's made the tea wrong again. I've drunk it."),
        ('08:00', 'market_stalls', None, "Just looking at the glass on the stalls. It's all bad glass. Bubbles in everything."),
        ('10:45', 'chapel', None, "It's quiet here. I like quiet. You can hear yourself decide things."),
        ('13:00', 'hollis_yard', None, "Bess lets me watch the carts go out. Don't ask why."),
        ('14:30', 'inn_rooms', 's7', "Unpacking. Or packing. I haven't decided. Mind the box, it's glass."),
        ('14:30', 'inn_rooms', None, "Packing. Mind the box, it's glass."),
        ('17:00', 'inn_hall', 's7', "Supper first. Then home. He'll have let the fire out."),
        ('17:00', 'inn_hall', None, "Supper. Last one here. ...Of the day, I mean. Last one of the day."),
        ('18:00', 'ferry_landing', None, "I'm only looking at the river. People do."),
    ]),
}

# What the base nodes say, where their own line only fits one place: heard on the way, or when sent elsewhere.
ELSEWHERE = {
    ('ada', 'office'): "Out and about, for once. If it's post, it'll keep till I'm behind the counter.",
    ('lettice', 'chapel'): 'Lettice Moor, choir mistress, for my sins. Be brief.',
    ('maren', 'out'): "I'm only out for a little. What is it, love?",
    ('maren', 'home'): "I'm only out for a little. What is it, love?",
}

# Other lines for a mended sorrow: (npc, base) -> (sorrow, text), with the base's own conditions.
MENDED = {
    ('hal', 'mill'): ('s1', 'No hurry. No hurry at all, these days. What is it?'),
    ('hal', 'sluice'): ('s1', "Look at her turn. There was a time I'd not have dared. Open these and the mill stops for the night, and Pryce would have had the mill by morning."),
}


def minutes(clock):
    return int(clock[:2]) * 60 + int(clock[3:])


def clock(m):
    return f'{m // 60:02d}:{m % 60:02d}'


END = minutes('23:59')


def hour(a, b):
    return {'check': 'hour', 'args': {'from': clock(a), 'to': clock(b)}}


def mended(tag):
    cond = {'check': 'mended', 'args': {'sorrow': tag.lstrip('!')}}
    return {**cond, 'not': True} if tag.startswith('!') else cond


def is_copy(node):
    return re.search(r'_g\d+$', node) is not None


def generated(entry):
    """An entry an earlier run wrote."""
    return is_copy(entry['to']) or any(c.get('check') == 'npc_at' and c['args'].get('range') == RANGE for c in entry.get('if', []))


def subtract(spans, a, b):
    return [(x, y) for lo, hi in spans for x, y in ((lo, min(hi, a)), (max(lo, b), hi)) if x < y]


def write(npc, keep, greetings, d):
    nodes = d['nodes'] = {k: v for k, v in d['nodes'].items() if not is_copy(k)}
    start = d['start'] if isinstance(d['start'], list) else [{'to': d['start']}]
    start = [e for e in start if not generated(e)]
    for (who, base), text in ELSEWHERE.items():
        if who == npc:
            nodes[base]['text'] = text
    count = 0

    def node(base, text):
        nonlocal count
        want = {**copy.deepcopy(nodes[base]), 'text': text}
        same = next((k for k, v in nodes.items() if v == want and (k == base or (is_copy(k) and k.rsplit('_g', 1)[0] == base))), None)
        if same is not None:
            return same
        count += 1
        nodes[f'{base}_g{count}'] = want
        return f'{base}_g{count}'

    stops = [(minutes(at), place, tag, text) for at, place, tag, text in greetings]
    free = {None: [(0, END)]}  # hours no earlier entry has answered: for everyone, and with a sorrow mended
    out = []
    for e in start:
        conds = e.get('if', [])
        rest = [c for c in conds if c.get('check') != 'hour']
        window = next((c['args'] for c in conds if c.get('check') == 'hour'), None)
        a, b = (minutes(window['from']), minutes(window['to'])) if window else (0, END)
        has = {c['args']['sorrow'] for c in rest if c.get('check') == 'mended' and not c.get('not')}
        if e['to'] not in keep:
            for at, place, tag, text in sorted(stops, key=lambda s: (-s[0], s[2] is None)):  # the latest stop first
                if tag is not None and tag.startswith('!') and tag[1:] in has:
                    continue
                if tag is None and any(s[0] == at and s[1] == place and s[2] in has for s in stops):
                    continue
                until = min([b] + [s[0] for s in stops if s[0] > at and s[1] == place and s[2] in (None, tag)])
                spans = free[None]
                for sorrow in {tag} | has:
                    for x, y in free.get(f'{sorrow} done', []):
                        spans = subtract(spans, x, y)
                for lo, hi in spans:
                    lo, hi = max(lo, a, at), min(hi, until)
                    if lo >= hi:
                        continue
                    more = [] if tag is None or tag in has else [mended(tag)]
                    out.append({'if': rest + more + [hour(lo, hi), {'check': 'npc_at', 'args': {'npc': npc, 'place': place, 'range': RANGE}}], 'to': node(e['to'], text)})
        if (npc, e['to']) in MENDED:
            sorrow, text = MENDED[npc, e['to']]
            out.append({'if': conds + [mended(sorrow)], 'to': node(e['to'], text)})
        out.append(e)
        if not rest:
            free[None] = subtract(free[None], a, b)
        elif len(rest) == 1 and len(has) == 1:
            free.setdefault(f'{next(iter(has))} done', []).append((a, b))
    d['start'] = out


for name, (keep, greetings) in GREET.items():
    path = Path(f'content/dialogues/d_{name}.json')
    d = json.loads(path.read_text())
    write(name, keep, greetings, d)
    path.write_text(json.dumps(d, indent=2, ensure_ascii=False) + '\n')
print('greetings written for', len(GREET), 'townsfolk')
