AMBIENTE=1.6; ESPOSIZIONE=0.08
Z=(0,0,0)
solo=bpy.data.collections.new('solo'); 
for o in pezzi.values(): solo.objects.link(o)
def tel(o): o.light_linking.receiver_collection=solo; return o   # luci che il cromo delle lettere non deve specchiare
pannello((-60,430,150),Z,560,280,7.0e6,(1,.97,.94),1)            # grande softbox in alto
tel(pannello((-120,330,-520),Z,760,360,3.2e6,(1,.965,.94),1))    # dietro in alto: lo riflette il vetro sdraiato
pannello((-520,40,120),Z,60,620,2.6e6,(1,.95,.9))                # lama sinistra
pannello((520,60,60),Z,50,620,3.2e6,(.92,.96,1))                 # lama destra
tel(pannello((-260,300,560),Z,300,200,5.5e6,(1,.98,.96),1))      # frontale: volume a lenti e lamelle
tel(pannello((560,60,540),Z,620,760,5.0e6,(1,.965,.95),1))       # telo a destra: sfumatura sul dorso in primo piano
pannello((-380,60,-330),Z,60,460,3.4e6)                          # controluce
pannello((380,120,-330),Z,60,460,3.4e6)

lettereC=bpy.data.collections.new('lettere'); lettereC.objects.link(pro)
def pl(o): o.light_linking.receiver_collection=lettereC; return o
pl(pannello((-420,300,900),(0,20,-150),760,300,9.0e6,(1,.98,.96),1))   # nastro di luce sulle facce delle lettere
pl(pannello((420,-60,900),(0,20,-150),300,500,4.5e6,(.9,.94,1),2))
tel(pannello((430,330,520),Z,40,420,2.6e6,(1,.99,.97)))    # striscia netta: arco di luce sulle lenti e sugli anelli
tel(pannello((250,520,380),Z,300,40,2.2e6,(.94,.97,1)))
