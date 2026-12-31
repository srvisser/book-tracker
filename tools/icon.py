from PIL import Image, ImageDraw
S=1024; im=Image.new('RGB',(S,S),'#d12f1c'); d=ImageDraw.Draw(im)
base=770
for x,w,h,c,b in [(205,150,470,'#ffd23f','#22110e'),(365,120,400,'#16324f','#ffe9c9'),(495,165,520,'#fff4f0','#d12f1c')]:
    d.rounded_rectangle((x,base-h,x+w,base),14,fill=c); d.rectangle((x,base-h+70,x+w,base-h+96),fill=b); d.rectangle((x,base-90,x+w,base-64),fill=b)
t=Image.new('RGBA',(S,S)); q=ImageDraw.Draw(t); q.rounded_rectangle((680,base-450,810,base),14,fill='#f28c9c'); q.rectangle((680,base-380,810,base-354),fill='#3b0d18')
t=t.rotate(12,center=(680,base),resample=Image.BICUBIC); t=t.transform(t.size,Image.AFFINE,(1,0,-90,0,1,0))
im.paste(t,(0,0),t); d.rectangle((150,base,874,base+34),fill='#8f1b0c')
for n in (180,192,512): im.resize((n,n),Image.LANCZOS).save(f'docs/icon-{n}.png')
