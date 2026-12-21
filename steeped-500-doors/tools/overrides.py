# One entry per level, read from that level's catalog text: what the automatic reading got wrong or left out.
# a = kind of space, h = ceiling ft, room/w/fw/fd = sizes ft, fm/wm = floor/wall material, fc/wc = colors,
# per = props placed in every room, props = props scattered, line = props along a hall wall, inh = who lives there.
FIX = {
 # Part 1: Classic backrooms and endless rooms
 4: dict(a='corridor', h=2.5, w=8, wm='metal', wc='#9a968a', fm='tile', fc='#d9d4c2', cm='dark', lux=40, K=4000, props=['pipe'], inh=dict(kind='herd', n=24)),
 5: dict(a='rooms', room=27, h=11, wm='glass', wc='#cfe0e4', fm='tile', fc='#e6e1d6', wallP=1, door=6, per=['counter', 'chair', 'chair', 'plant'], props=[], nprops=0, lk='can', inh=dict(kind='npc', col='#2a3040')),
 6: dict(a='hall', w=10, h=8, fm='checker', fc='#cfc7a8', wc='#e8e2cc', line=['counter', 'sink', 'counter', 'vending'], lsp=13, sideP=0.1, inh=dict(kind='swarm', col='#8a8a86', n=30)),
 7: dict(a='corridor', w=5, h=9, wm='paper', wc='#e6dcc0', fm='carpet', fc='#6a3a2a', lk='bulb', ls=15, props=['door'], inh=dict(kind='herd', col='#e6dcc0', n=16)),
 8: dict(a='rooms', room=13, h=8, fm='lino', fc='#a8d4b8', wm='paint', wc='#b8bab6', props=['locker', 'desk'], per=['locker'], inh=dict(kind='npc', col='#8a8c90')),
 9: dict(a='rooms', room=14, h=5.25, fm='carpet', fc='#cdbf9f', wm='paint', wc='#d8ceb4', cm='plain', ccm='carpet', cc='#cdbf9f', door=2.5, lk='can', props=['box'], inh=dict(kind='npc', h=4.4, col='#6a5a40')),
 11: dict(a='corridor', w=4, h=14, wh=7.5, wm='metal', wc='#8a2a2a', fm='carpet', fc='#6a2030', lk='bulb', ls=25, props=['chair'], inh=dict(kind='voice')),
 12: dict(a='hall', w=6, h=9, fm='metal', fc='#5a5c60', wm='block', wc='#9a9c98', ls=30, sideP=0.12, len=500, inh=dict(kind='swarm', col='#60a0ff', n=20)),
 13: dict(a='plain', h=9, fw=400, fd=400, fm='carpet', fc='#5a6a7a', wet=1, depth=0.35, per=['desk', 'desk'], props=[], nprops=0, lk='troffer', ls=10, inh=dict(kind='herd', col='#5a6a7a', n=14)),
 14: dict(a='rooms', room=16, h=9, fm='wood', fc='#a07848', wm='paint', wc='#e8e4d8', wallP=1, door=3, lk='bulb', props=[], nprops=0, inh=dict(kind='watch', col='#3a4a5a')),
 16: dict(a='corridor', w=7, h=7, wm='metal', wc='#a8aaae', fm='metal', fc='#9a9ca0', cm='plain', ccm='metal', cc='#a8aaae', lux=60, K=6500, ls=40, props=['box'], inh=dict(kind='herd', col='#7a7c80', n=10)),
 18: dict(a='rooms', room=13, h=8, fm='plywood', fc='#c8a878', wm='paper', wc='#e8a0b0', cm='dark', cc='#5a4a3a', lk='bulb', props=['box'], inh=dict(kind='herd', col='#e8a0b0', n=12)),
 19: dict(a='corridor', w=3, h=28, wh=11, wm='box', wc='#b08a58', fm='concrete', fc='#8a8884', cm='dark', ls=25, props=['box'], inh=dict(kind='voice')),
 20: dict(a='rooms', room=13, h=9, fm='carpet', fc='#6a7a8a', wm='paint', wc='#e8e6e0', lux=600, per=['desk', 'plant'], inh=dict(kind='watch', col='#2a2a30')),
 21: dict(a='rooms', room=14, h=8, fm='concrete', fc='#8a8884', wm='block', wc='#dedbd0', cm='plain', ccm='concrete', cc='#7a7874', wallP=1, door=4, lk='bulb', per=['bin'], props=[], nprops=0, echo=1.2, inh=dict(kind='voice')),
 22: dict(a='rooms', room=15, h=7.33, fm='carpet', fc='#7a3a20', wm='wood', wc='#5a3a22', lk='can', ls=6, per=['sofa', 'tv'], props=['plant', 'table'], inh=dict(kind='npc', col='#8a6a40')),
 23: dict(a='rooms', room=24, h=14, fm='paint', fc='#7a7a7a', wm='paint', wc='#7a7a7a', cm='plain', cc='#7a7a7a', lk='panel', flick=0, props=[], nprops=0, inh=dict(kind='watch', col='#7a7a7a', faceless=True)),
 25: dict(a='rooms', room=10, h=8, fm='carpet', fc='#6a2030', wm='wood', wc='#8a6238', wallP=1, door=3.5, lk='bulb', per=['door'], props=[], nprops=0, inh=dict(kind='voice')),
}
