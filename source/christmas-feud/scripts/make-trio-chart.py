"""Print the one-page concert lead sheet from winter_trio.SCORE."""
from io import BytesIO
import re
import verovio, cairosvg, fitz
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from winter_trio import form, OUT, TITLE, BPM

bars=list(form())
chord_names={'F69':'F6/9','Fmaj9':'Fmaj9','D7#9':'D7(♯9)','D7b9':'D7(♭9)','A7b9':'A7(♭9)','Bbmaj9':'B♭maj9','Ab13':'A♭13'}
tk=verovio.toolkit()
tk.setOptions(dict(breaks='auto',header='none',footer='none',pageWidth=2130,pageHeight=500,adjustPageHeight=True,
                   minLastJustification=0.0,unit=9.7,svgViewBox=True,xmlIdChecksum=True,
                   pageMarginLeft=0,pageMarginRight=0,pageMarginBottom=3,pageMarginTop=3,mnumInterval=0))
def measure(bar):
    number,pos,m,chords,melody,*_=bar
    pieces=[]
    t=0
    Bflat=True
    for i,(name,units) in enumerate(melody):
        d={1:8,2:4,3:4,4:2,6:2}[units]
        dots=' dots="1"' if units in [3,6] else ''
        if name=='R':
            nt=f'<rest dur="{d}"{dots}/>'
        else:
            acc=''
            if name.startswith('B') and ('b' in name)!=Bflat:
                Bflat=not Bflat
                acc=' accid="f"' if Bflat else ' accid="n"'
            nt=f'<note pname="{name[0].lower()}" oct="{name[-1]}" dur="{d}"{dots}{acc}/>'
        if units==1 and t%2==0 and t+1<2*m and name!='R':
            if i+1<len(melody) and melody[i+1][1]==1:
                nt='<beam>'+nt
        if pieces and pieces[-1].startswith('<beam>'):nt+='</beam>'
        pieces.append(nt)
        t+=units
    marks=''
    for i,symbol in enumerate(chords):
        beat=1 if i==0 else 3 if m==4 else 2
        marks+=f'<harm staff="1" tstamp="{beat}" place="above">{chord_names.get(symbol,symbol)}</harm>'
    right='end' if number==41 else 'dbl' if number in [1,17] else 'single'
    return f'<measure right="{right}"><staff n="1"><layer n="1">{"".join(pieces)}</layer></staff>{marks}</measure>'

def system(start,count):
    meter=bars[start][2]
    time=f'meter.count="{meter}" meter.unit="4"' if start in [0,18] else ''
    doc=f"""<mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="5.0">
    <meiHead><fileDesc><titleStmt><title>{TITLE}</title></titleStmt><pubStmt/></fileDesc></meiHead>
    <music><body><mdiv><score><scoreDef {time} key.sig="1f"><staffGrp><staffDef n="1" lines="5" clef.shape="G" clef.line="2"/></staffGrp></scoreDef>
    <section>{''.join(measure(b) for b in bars[start:start+count])}</section></score></mdiv></body></music></mei>"""
    tk.setOptions({'pageWidth':1150 if count==2 else 2100})
    assert tk.loadData(doc)
    svg=tk.renderToSVG(1)
    # Print the chord names separately using the note positions from the engraving.
    labelx=[int(x) for x in re.findall(r'<text x="([0-9]+)"',svg)]
    labels=[chord_names.get(ch,ch) for item in bars[start:start+count] for ch in item[3]]
    assert len(labelx)==len(labels),(start,labelx,labels)
    svg=re.sub(r'<text .*?</text>','',svg,flags=re.DOTALL)
    pdf=fitz.open(stream=cairosvg.svg2pdf(bytestring=svg.encode()),filetype='pdf')
    return pdf, list(zip(labelx,labels))

def build():
    pts=BytesIO()
    c=Canvas(pts,pagesize=(612,792),invariant=True)
    pdfmetrics.registerFont(TTFont('Chord','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
    ink='#152739'; red='#912836'; green='#155342'; muted='#546575'
    def label(x,y,txt,face='Helvetica',size=10,color=ink,right=False):
        c.setFillColor(HexColor(color))
        c.setFont(face,size)
        (c.drawRightString if right else c.drawString)(x,792-y,txt)
    def rule(y,x1=24,x2=587):
        c.setLineWidth(.55)
        c.setStrokeColor(HexColor('#bdab84'))
        c.line(x1,792-y,x2,792-y)
    c.setTitle(TITLE+' | Jazz trio lead sheet')
    label(25,25,'CHRISTMAS FEUD     /     WRITING MUSIC', 'Helvetica-Bold',8.6,red)
    label(24,51,TITLE,'Times-Bold',27,green)
    label(587,29,'Piano, upright bass and brushes','Helvetica-Bold',11,ink,True)
    label(587,46,'Concert F     /     Quarter note = 96     /     90 seconds','Helvetica',10,muted,True)
    rule(60)
    label(25,78,'Deck the Halls','Times-Bold',15,red)
    label(587,77,'Light swing     /     Let the eighth notes lean back.','Helvetica',9.5,green,True)
    label(355,101,'Two-bar introduction','Helvetica-Bold',10,green)
    label(355,116,'Let the piano lead. Keep the bass in two,','Helvetica',9.4,ink)
    label(355,129,'then walk on the second phrase.','Helvetica',9.4,ink)
    rule(377)
    label(25,396,'We Wish You a Merry Christmas','Times-Bold',15,red)
    label(587,395,'Jazz waltz     /     Keep the quarter-note pulse.','Helvetica',9.5,green,True)
    rule(756)
    label(25,772,'Traditional melodies   /   Lead sheet in concert pitch','Helvetica',8.7,muted)
    label(587,772,'Let the last F6/9 ring to the end of the bar.','Helvetica-Oblique',9.2,green,True)
    systems=[]
    for start in [0,2,6,10,14,18,22,26,30,34,38]:
        count=2 if start==0 else 4
        y=86 if not start else 144+56*((start-2)//4) if start<18 else 407+58*((start-18)//4)
        pdf,marks=system(start,count)
        width=530*(1150/2100 if start==0 else 1)
        h=width*pdf[0].rect.height/pdf[0].rect.width
        assert h<58,(start,h)
        systems.append((fitz.Rect(56,y,56+width,y+h),pdf))
        label(45,y+29,str(start+1),'Helvetica-Bold',8.7,muted,True)
        r=0
        for ix,ch in marks:
            x=56+530*ix/21000
            length=pdfmetrics.stringWidth(ch,'Chord',9.1)
            assert x-r>=1,(start,ch,x-r)
            label(x,y+8.55,ch,'Chord',9.1,green)
            r=x+length
    c.showPage()
    c.save()
    result=fitz.open(stream=pts.getvalue(),filetype='pdf')
    for rect,pdf in systems:result[0].show_pdf_page(rect,pdf,0)
    result.set_metadata({'title':TITLE+' | Jazz trio lead sheet','subject':'Traditional Christmas melodies for piano, upright bass and brushes'})
    result.save(str(OUT/'Snow-on-the-Keys.pdf'),garbage=4,deflate=True,no_new_id=True)
    print('Wrote',len(systems),'systems with',len(bars),'bars.')

if __name__=='__main__':build()
