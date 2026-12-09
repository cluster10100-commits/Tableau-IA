from PIL import Image, ImageDraw
def make(size, pad_ratio, path, rounded=True):
    S = size*4
    im = Image.new('RGBA', (S, S), (0,0,0,0))
    d = ImageDraw.Draw(im)
    bg = (18,21,28,255)
    if rounded: d.rounded_rectangle([0,0,S-1,S-1], radius=int(S*0.22), fill=bg)
    else: d.rectangle([0,0,S,S], fill=bg)
    pad = S*pad_ratio; w = S-2*pad
    bars = [(1.0,(155,180,255)),(0.78,(217,119,87)),(0.58,(25,195,125)),(0.40,(242,201,76))]
    bh = w*0.13; gap = w*0.075; total = 4*bh+3*gap; y = pad+(w-total)/2
    for i,(frac,col) in enumerate(bars):
        x0 = pad + w*0.08; dot = bh
        d.ellipse([x0, y, x0+dot, y+dot], fill=col+(255,))
        bx = x0+dot*1.6; bw = (w*0.84-dot*1.6)*frac
        d.rounded_rectangle([bx, y+bh*0.2, bx+bw, y+bh*0.8], radius=int(bh*0.3), fill=(38,43,54,255))
        d.rounded_rectangle([bx, y+bh*0.2, bx+bw, y+bh*0.8], radius=int(bh*0.3), fill=col+(255,))
        y += bh+gap
    im.resize((size,size), Image.LANCZOS).save(path)
make(192, 0.16, 'icons/icon-192.png')
make(512, 0.16, 'icons/icon-512.png')
make(512, 0.24, 'icons/icon-maskable-512.png', rounded=False)
make(180, 0.16, 'icons/apple-touch-icon.png', rounded=False)
