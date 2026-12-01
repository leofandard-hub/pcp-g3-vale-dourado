"""Faz o vídeo do slide 1 (spot de 5 s) começar sozinho, sem clique e sem som, e parar no último quadro.
O pptxgenjs insere o vídeo, mas não grava a linha do tempo de reprodução automática."""
import re, sys, zipfile, shutil, os

pptx = sys.argv[1]
tmp = pptx + '.tmp'
with zipfile.ZipFile(pptx) as zin, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == 'ppt/slides/slide1.xml':
            xml = data.decode('utf-8')
            m = re.search(r'<p:pic>.*?<p:cNvPr id="(\d+)"[^>]*>.*?<a:videoFile', xml, re.S)
            if m and '<p:timing>' not in xml:
                sp = m.group(1)
                timing = (
                    '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
                    '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
                    '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
                    '<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                    '<p:par><p:cTn id="5" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="afterEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                    f'<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="6" dur="5000" fill="hold"/><p:tgtEl><p:spTgt spid="{sp}"/></p:tgtEl></p:cBhvr></p:cmd>'
                    '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
                    '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
                    '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
                    '<p:video><p:cMediaNode vol="0" mute="1" showWhenStopped="1"><p:cTn id="7" fill="hold" display="1"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst></p:cTn>'
                    f'<p:tgtEl><p:spTgt spid="{sp}"/></p:tgtEl></p:cMediaNode></p:video>'
                    '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>')
                # p:timing vem depois de p:clrMapOvr (e de p:transition, se houver)
                xml = re.sub(r'(</p:clrMapOvr>(?:<p:transition.*?</p:transition>|<p:transition[^>]*/>)?)', r'\1' + timing, xml, count=1, flags=re.S)
                print('vídeo da capa com reprodução automática (spid', sp + ')')
            data = xml.encode('utf-8')
        zout.writestr(item, data)
shutil.move(tmp, pptx)
