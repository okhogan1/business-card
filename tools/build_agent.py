"""Build one agent's business card folder from Lugean's as the template.
Usage: python3 tools/build_agent.py slug "Full Name" First "TITLE" "(252) 555-1234" email@starteamrealestate.com headshot.jpg bio-slug [card-version]
The headshot must be the one on the agent's About page on the website.
"""
import sys, os, io, base64, json, shutil, qrcode
from PIL import Image, ImageDraw, ImageFont, ImageOps
slug,name,first,title,phone,email,head,bio=sys.argv[1:9]
VER=sys.argv[9] if len(sys.argv)>9 else "1"
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T=os.path.join(R,'lugean-hogan'); D=os.path.join(R,slug)
os.makedirs(os.path.join(D,'card'),exist_ok=True)
URL=f'https://okhogan1.github.io/business-card/{slug}/'
def sub(s):
    for a,b in (('https://starteamrealestate.com/lugean-hogan/',f'https://starteamrealestate.com/{bio}/'),('lugean-hogan',slug),('Lugean Hogan',name),('Lugean',first),('TEAM LEADER | REALTOR®',title.upper())):
        s=s.replace(a,b)
    return s
tpl={f:open(os.path.join(T,f)).read() for f in ('index.html','show.html','share.html')}
for f,txt in tpl.items():
    assert len(txt)>500, 'template file is empty: '+f
    open(os.path.join(D,f),'w').write(sub(txt))
if D!=T: shutil.copy(os.path.join(T,'logo.png'),D)
src=Image.open(head).convert('RGB'); src=ImageOps.fit(src,(600,600)); src.save(os.path.join(D,f'{slug}.jpg'),quality=88)
src.resize((180,180)).save(os.path.join(D,'icon.png'))
for s in (192,512):
    src.resize((s,s),Image.LANCZOS).save(os.path.join(D,f'icon-{s}.png'))
    bg=Image.new('RGB',(s,s),(250,246,240)); i=int(s*.8); bg.paste(src.resize((i,i)),((s-i)//2,(s-i)//2)); bg.save(os.path.join(D,f'icon-{s}-maskable.png'))
m=json.load(open(os.path.join(T,'manifest.json')))
m=json.loads(sub(json.dumps(m,ensure_ascii=False))); json.dump(m,open(os.path.join(D,'manifest.json'),'w'),indent=1,ensure_ascii=False)
digits='+1'+''.join(c for c in phone if c.isdigit())[-10:]
b=io.BytesIO(); src.resize((300,300)).save(b,'JPEG',quality=80); ph='PHOTO;ENCODING=b;TYPE=JPEG:'+base64.b64encode(b.getvalue()).decode()
last=name.split()[-1]; given=' '.join(name.split()[:-1])
lines=['BEGIN:VCARD','VERSION:3.0',f'N:{last};{given};;;',f'FN:{name}','ORG:Star Team Real Estate',f'TITLE:{title}',f'TEL;TYPE=CELL:{digits}',f'EMAIL;TYPE=WORK:{email}',f'URL:https://starteamrealestate.com/{bio}/']+[ph[:75]]+[' '+ph[k:k+74] for k in range(75,len(ph),74)]+['END:VCARD']
open(os.path.join(D,f'{slug}.vcf'),'w',newline='\r\n').write('\n'.join(lines)+'\n')
q=qrcode.QRCode(border=2,box_size=12,error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(URL); q.make()
q.make_image(fill_color=(26,41,66),back_color='white').save(os.path.join(D,'qr.png'))
# card picture + PDF
W,H=1080,1920; NAVY=(26,41,66); TAN=(200,150,104); CREAM=(250,246,240)
def lora(s,w=600):
    f=ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf',s)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
sans=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
im=Image.new('RGB',(W,H),CREAM); d=ImageDraw.Draw(im)
t=lambda y,x,f,c: d.text((W/2,y),x,font=f,fill=c,anchor='mm')
lg=Image.open(os.path.join(T,'logo.png')).convert('RGBA'); lg.thumbnail((330,330)); im.paste(lg,((W-lg.width)//2,50),lg)
p=src.resize((380,380)); mk=Image.new('L',(380,380),0); ImageDraw.Draw(mk).ellipse((0,0,379,379),fill=255)
d.ellipse(((W-396)//2,412,(W+396)//2,808),fill=TAN); im.paste(p,((W-380)//2,420),mk)
t(880,name,lora(76,700),NAVY); t(950,title.upper(),sans(32),TAN); t(1000,'Star Team Real Estate',lora(40,500),NAVY)
t(1070,phone,sans(40),NAVY); t(1122,(lambda l:(l.upper() if len(l)<=2 else l.capitalize()))(email.split('@')[0])+'@StarTeamRealEstate.com',sans(36),NAVY)
qi=Image.open(os.path.join(D,'qr.png')).convert('RGB').resize((420,420),Image.NEAREST); im.paste(qi,((W-420)//2,1180))
t(1630,'Scan to connect with me',sans(32),NAVY)
BX=(110,1720,970,1876); d.rounded_rectangle(BX,28,fill=NAVY,outline=TAN,width=5)
t(1772,'See Our Homes & Guides',lora(52,600),(255,255,255)); t(1834,f'okhogan1.github.io/business-card/{slug}',sans(30 if len(slug)<15 else 28),(224,190,161))
png=os.path.join(D,'card',f'{name.replace(" ","_").replace(".","")}_Business_Card_v{VER}.png'); im.save(png)
from reportlab.pdfgen import canvas
k=.4; c=canvas.Canvas(png[:-4]+'.pdf',pagesize=(W*k,H*k)); c.setTitle(f'{name} - Star Team Real Estate'); c.drawImage(png,0,0,W*k,H*k)
for bx in (BX,((W-420)//2,1180,(W+420)//2,1600)): c.linkURL(URL,(bx[0]*k,(H-bx[3])*k,bx[2]*k,(H-bx[1])*k),relative=0)
c.save(); print(png)
