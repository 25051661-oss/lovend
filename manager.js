// Manager.js - handles media manager UI, preloads images into slots 0 & 1, supports audio file and exports video (canvas + audio)
(function(){
    const MAX_TOTAL = 15;
    const MAX_PER_SLOT = 4;
    const slots = [[], [], [], []];

    const totalCountEl = document.getElementById('totalCount');
    const downloadArea = document.getElementById('downloadArea');
    const canvas = document.getElementById('slideshowCanvas');
    const ctx = canvas.getContext('2d');

    function updateTotal() {
        const total = slots.reduce((s,a) => s + a.length, 0);
        totalCountEl.textContent = `Total photos: ${total} / ${MAX_TOTAL}`;
        return total;
    }

    function renderPreviews(){
        for (let i=0;i<4;i++){
            const preview = document.getElementById('preview-'+i);
            preview.innerHTML = '';
            slots[i].forEach((fileObj, idx)=>{
                const thumb = document.createElement('div'); thumb.className='thumb';
                const img = document.createElement('img'); img.src = fileObj.dataURL; img.alt = fileObj.name || '';
                const rem = document.createElement('button'); rem.className='thumb-remove'; rem.textContent='✕';
                rem.addEventListener('click', ()=>{ slots[i].splice(idx,1); renderPreviews(); updateTotal(); });
                thumb.appendChild(img); thumb.appendChild(rem); preview.appendChild(thumb);
            });
        }
    }

    // handle file inputs
    document.querySelectorAll('[data-slot-input]').forEach(input => {
        input.addEventListener('change', async (e) => {
            const slotIndex = Number(input.getAttribute('data-slot-input'));
            const files = Array.from(input.files || []);
            const currentTotal = slots.reduce((s,a)=>s+a.length,0);
            const availableTotal = Math.max(0, MAX_TOTAL - currentTotal);
            const availableSlot = Math.max(0, MAX_PER_SLOT - slots[slotIndex].length);
            const allowed = Math.min(availableTotal, availableSlot);
            if (allowed <= 0) { alert('Cannot add more photos: limit reached.'); input.value=''; return; }
            const toTake = files.slice(0, allowed);
            for (const f of toTake){
                const dataURL = await new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(f); });
                slots[slotIndex].push({ file:f, dataURL, name: f.name });
            }
            renderPreviews(); updateTotal(); input.value='';
        });
    });

    // Auto-load PRELOADED_IMAGES into slots 0 & 1 only
    if (window.PRELOADED_IMAGES && Array.isArray(PRELOADED_IMAGES)){
        const list = PRELOADED_IMAGES.slice(0, MAX_TOTAL);
        let idx = 0;
        for (const path of list){
            // only place into slot 0 or 1 (first two slots preloaded)
            const targetSlot = idx % 2; // 0 or 1
            if (slots[targetSlot].length < MAX_PER_SLOT) {
                slots[targetSlot].push({ file: null, dataURL: path, name: path.split('/').pop() });
            }
            idx++;
            if (slots[0].length >= MAX_PER_SLOT && slots[1].length >= MAX_PER_SLOT) break;
        }
        renderPreviews(); updateTotal();
    }

    // Clear all
    document.getElementById('clearAllBtn').addEventListener('click', ()=>{ for(let i=0;i<4;i++) slots[i]=[]; renderPreviews(); updateTotal(); downloadArea.innerHTML=''; });

    // create video with background audio (if provided)
    document.getElementById('createVideoBtn').addEventListener('click', async ()=>{
        const total = updateTotal(); if (total===0){ alert('Add photos before creating video'); return; }
        const perSec = Math.max(1, Number(document.getElementById('perDuration').value) || 2);

        // collect images order: slots 0..3
        const images = [];
        for (let i=0;i<4;i++) for (const o of slots[i]) images.push(o.dataURL);
        const selected = images.slice(0, MAX_TOTAL);
        const imgs = await Promise.all(selected.map(src=>new Promise(res=>{ const im=new Image(); im.onload=()=>res(im); im.src=src; })));

        // audio handling: allow user-supplied audio file
        const audioInput = document.getElementById('audioInput');
        let audioURL = null; let audioEl = null;
        if (audioInput && audioInput.files && audioInput.files[0]){
            audioURL = URL.createObjectURL(audioInput.files[0]);
            audioEl = new Audio(audioURL);
            audioEl.crossOrigin = 'anonymous';
            audioEl.loop = false;
        }

        // draw helper
        const w = canvas.width, h = canvas.height;
        function drawImageCover(img){ const arImg = img.width / img.height; const arCanvas = w/h; let drawW,drawH,dx,dy; if (arImg>arCanvas){ drawW=w; drawH=w/arImg; dx=0; dy=(h-drawH)/2; } else { drawH=h; drawW=h*arImg; dy=0; dx=(w-drawW)/2; } ctx.fillStyle='#000'; ctx.fillRect(0,0,w,h); ctx.drawImage(img, dx, dy, drawW, drawH);
            // caption overlay: Netflix-like centered red text
            const caption = 'COMMITMENT ND US';
            ctx.font = '48px "Helvetica Neue", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            // glow
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.fillRect(0, h - 110, w, 110);
            ctx.fillStyle = '#e50914';
            ctx.shadowColor = 'rgba(229,9,20,0.9)';
            ctx.shadowBlur = 20;
            ctx.fillText(caption, w/2, h - 40);
            ctx.shadowBlur = 0;
        }

        // prepare stream: combine canvas video and audio (if any)
        canvas.style.display='block';
        const videoStream = canvas.captureStream(30);
        let mixedStream = videoStream;

        if (audioEl){
            // play audio so captureStream has content; create combined stream
            await audioEl.play().catch(()=>{});
            const audioStream = audioEl.captureStream();
            const combined = new MediaStream();
            videoStream.getVideoTracks().forEach(t=>combined.addTrack(t));
            audioStream.getAudioTracks().forEach(t=>combined.addTrack(t));
            mixedStream = combined;
        }

        const mimeType = 'video/webm;codecs=vp9,opus';
        const recorder = new MediaRecorder(mixedStream, { mimeType });
        const chunks = [];
        recorder.ondataavailable = e=>{ if (e.data && e.data.size) chunks.push(e.data); };
        recorder.start();

        // render each image for perSec seconds
        for (const im of imgs){
            const start = performance.now();
            drawImageCover(im);
            while (performance.now() - start < perSec*1000) await new Promise(r=>requestAnimationFrame(r));
        }

        recorder.stop();
        await new Promise(res=>recorder.onstop = res);

        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        downloadArea.innerHTML = '';
        const a = document.createElement('a'); a.href=url; a.download='love_slideshow.webm'; a.textContent='Download video (webm)'; a.className='btn-start';
        downloadArea.appendChild(a);

        // cleanup
        if (audioURL) URL.revokeObjectURL(audioURL);
        if (audioEl){ audioEl.pause(); audioEl.src=''; }
    });

})();
