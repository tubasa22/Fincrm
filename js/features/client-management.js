function closeDetail(){
  document.getElementById('detailPg').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  window.scrollTo(0,0);
}

// ══════════════════════════════════════
// FILE UPLOAD
// ══════════════════════════════════════
function openFileUpload(clientName){
  currentUploadClient = clientName;
  pendingFiles = [];
  document.getElementById('fileClientName').textContent = '👤 ' + clientName;
  document.getElementById('pendingFiles').innerHTML = '';
  const btn = document.getElementById('uploadBtn');
  btn.style.display = 'none';
  btn.disabled = false;
  document.getElementById('uploadProgFill').style.width = '0%';
  document.getElementById('uploadStatus').textContent = '';
  document.getElementById('uploadProg').classList.remove('on');
  document.getElementById('fileInput').value = '';
  document.getElementById('fileModal').classList.add('on');
}
function handleDrop(e){e.preventDefault();document.getElementById('fileDrop').classList.remove('drag');handleFiles(e.dataTransfer.files);}
function handleFiles(files){
  for(const f of files){if(f.size>10*1024*1024){toast('❌ '+f.name+' — 10MB 초과');continue;}pendingFiles.push(f);}
  renderPendingFiles();
}
function renderPendingFiles(){
  const el=document.getElementById('pendingFiles');
  if(!pendingFiles.length){el.innerHTML='';document.getElementById('uploadBtn').style.display='none';return;}
  el.innerHTML=pendingFiles.map((f,i)=>`
    <div class="file-item">
      <span class="file-icon">${fileIcon(f.name)}</span>
      <span class="file-name">${f.name}</span>
      <span class="file-size">${(f.size/1024).toFixed(0)}KB</span>
      <button onclick="removePending(${i})" style="border:none;background:none;cursor:pointer;color:var(--text3);font-size:16px">✕</button>
    </div>`).join('');
  document.getElementById('uploadBtn').style.display = 'inline-flex';
}
function removePending(i){ pendingFiles.splice(i,1); renderPendingFiles(); }
async function uploadFiles(){
  if(!pendingFiles.length) return;
  if(isDemo){ toast('데모 모드에서는 실제 업로드가 안 됩니다'); return; }
  const fileType = document.getElementById('fileType').value;
  const progWrap = document.getElementById('uploadProg');
  const progFill = document.getElementById('uploadProgFill');
  const status   = document.getElementById('uploadStatus');
  const btn      = document.getElementById('uploadBtn');
  progWrap.classList.add('on');
  btn.disabled = true;
  let done = 0;
  for(const f of pendingFiles){
    status.textContent = `업로드 중: ${f.name} (${done+1}/${pendingFiles.length})`;
    try{
      await driveUpload(f, currentUploadClient, fileType);
      done++;
      progFill.style.width = Math.round(done/pendingFiles.length*100)+'%';
    }catch(e){
      status.textContent = '❌ 실패: '+e.message;
      btn.disabled = false;
      return;
    }
  }
  status.textContent = `✅ ${done}개 파일 업로드 완료!`;
  btn.style.display = 'none';
  btn.disabled = false;
  pendingFiles = [];
  document.getElementById('pendingFiles').innerHTML = '';
  document.getElementById('fileInput').value = '';
  toast('✅ '+done+'개 파일이 Google Drive에 업로드되었습니다!');
  const c = clients.find(x=>x.name===currentUploadClient);
  if(c) setTimeout(()=>loadClientDocs(currentUploadClient, c.rowIdx), 1000);
}

// ══════════════════════════════════════
// ★★★ saveClient — 핵심 수정 ★★★
// ══════════════════════════════════════
function normalizePlan(plan){
  return String(plan||'').trim().toUpperCase().replace(/[\s-]+/g,'');
}
function hasPlanInfo(plan){
  return ['MAPD','PDP','MEDIGAP','CSNP','DSNP','DUALPLAN','SUPPLEMENT'].includes(normalizePlan(plan));
}
function clearLegacyPlanOption(select){
  select.querySelectorAll('option[data-legacy-plan="true"]').forEach(option=>option.remove());
}

function togglePlanFields(){
  const plan = document.getElementById('f_plan').value;
  document.getElementById('planExtraFields').style.display = (!plan || hasPlanInfo(plan)) ? 'block' : 'none';
  const pdpWrap = document.getElementById('pdpProdWrap');
  if(pdpWrap) pdpWrap.style.display = (plan.toUpperCase()==='MEDIGAP') ? 'block' : 'none';
  updateProdSuggestions();
}
function clearPlanFields(){
  ['f_mbi','f_medical_no','f_pcp','f_pcp_phone','f_network','f_group_no','f_conditions']
    .forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  setMedListState('');
  document.getElementById('planExtraFields').style.display='none';
}
function openAddClient(){
  currentEditingRowIdx=null;
  resetMbiDuplicateWarning();
  set('mTitle','👤 신규 고객 등록');
  document.getElementById('eRow').value='';document.getElementById('eNo').value='';
  document.getElementById('eActive').value='TRUE';
  document.getElementById('f_prod_name').value='';
  ['fname','mname','lname','address1','city','state','zip','phone','phone2','email','memo'].forEach(f=>{const el=document.getElementById('f_'+f);if(el)el.value='';})
  document.getElementById('f_dob').value='';
  document.getElementById('f_next').value='';
  document.getElementById('f_prod').value='';
  const aptEl = document.getElementById('apt');
  if(aptEl) aptEl.value='';
  const pdpEl = document.getElementById('f_pdp_prod');
  if(pdpEl) pdpEl.value = '';
  const pdpWrap = document.getElementById('pdpProdWrap');
  if(pdpWrap) pdpWrap.style.display = 'none';
  const planSelect=document.getElementById('f_plan');
  clearLegacyPlanOption(planSelect);
  planSelect.value='';
  document.getElementById('f_ref').value='FALSE';
  document.getElementById('f_ref_chk').checked=false;
  document.getElementById('f_agent_wrap').style.display='none';
  document.getElementById('f_agent_badge') && (document.getElementById('f_ref_badge').style.display='none');
  const agEl=document.getElementById('f_agent'); if(agEl) agEl.value='';
  clearPlanFields();
  updateProdSuggestions();
  document.getElementById('clientModal').classList.add('on');
}
function openEditClient(rowIdx){
  const c=clients.find(x=>x.rowIdx===rowIdx);if(!c)return;
  currentEditingRowIdx=rowIdx;
  resetMbiDuplicateWarning();
  set('mTitle','✏️ 고객 정보 수정');
  document.getElementById('eRow').value=rowIdx;
  document.getElementById('eNo').value=c.no;
  document.getElementById('eActive').value=c.active||'TRUE';
  document.getElementById('f_prod_name').value=c.prodName||'';
  document.getElementById('f_fname').value=c.fname;
  document.getElementById('f_mname').value=c.mname;
  document.getElementById('f_lname').value=c.lname;
  document.getElementById('f_address1').value=c.address1;
  const aptEl = document.getElementById('apt');
  if(aptEl) aptEl.value=''; // Apt/Unit은 아직 시트 저장 컬럼이 없어 초기화만 함
  document.getElementById('f_city').value=c.city;
  document.getElementById('f_zip').value=c.zip;
  document.getElementById('f_phone').value=c.phone;
  document.getElementById('f_phone2').value=c.phone2||'';
  document.getElementById('f_email').value=c.email;
  document.getElementById('f_state').value=c.state||'';
  // dob → MM/DD/YYYY 변환해서 표시
  const parsedDob = parseDob(c.dob);
  document.getElementById('f_dob').value = parsedDob
    ? formatDobUS(parsedDob)
    : (c.dob||'');
  document.getElementById('f_next').value=c.next||'';
  const planSelect=document.getElementById('f_plan');
  clearLegacyPlanOption(planSelect);
  if(c.plan && !Array.from(planSelect.options).some(option=>option.value===c.plan)){
    const legacyOption=document.createElement('option');
    legacyOption.value=c.plan;
    legacyOption.textContent=c.plan+' (기존 값)';
    legacyOption.dataset.legacyPlan='true';
    planSelect.appendChild(legacyOption);
  }
  planSelect.value=c.plan;
  togglePlanFields();
  setProdValue(c.prod||'');
  updateProdSuggestions();
  document.getElementById('f_memo').value=c.memo;
  const isRef = c.ref==='TRUE';
  document.getElementById('f_ref').value=c.ref;
  document.getElementById('f_ref_chk').checked=isRef;
  document.getElementById('f_agent_wrap').style.display=isRef?'block':'none';
  document.getElementById('f_ref_badge').style.display=isRef?'inline-flex':'none';
  const agEl=document.getElementById('f_agent'); if(agEl) agEl.value=c.agent||'';
  setMedListState('');
  if(hasPlanInfo(c.plan)){
    document.getElementById('planExtraFields').style.display='block';
    const pi=allPlanInfo.find(p=>p.name.trim()===c.name.trim())||{};
    document.getElementById('f_mbi').value=pi.mbi||'';
    document.getElementById('f_medical_no').value=pi.medical_no||'';
    document.getElementById('f_pcp').value=pi.pcp||'';
    document.getElementById('f_pcp_phone').value=pi.pcp_phone||'';
    document.getElementById('f_network').value=pi.network||'';
    document.getElementById('f_group_no').value=pi.group_no||'';
    setMedListState(pi.meds||'');
    document.getElementById('f_conditions').value=pi.conditions||'';
  }
  document.getElementById('clientModal').classList.add('on');
}

async function getNextClientNo(){
  try{
    const res = await sheetsReq('GET', `${MAIN_ID}/values/A:A`);
    const rows = res.values || [];
    const maxNo = rows.slice(1).reduce((max, r) => {
      const n = parseInt(r[0]);
      return isNaN(n) ? max : Math.max(max, n);
    }, 0);
    return (maxNo + 1).toString();
  }catch(e){
    // 폴백: API 실패 시 기존 방식(화면에 로드된 목록 기준)으로 대체
    return (Math.max(0, ...clients.map(c=>parseInt(c.no)||0))+1).toString();
  }
}

let mainSheetIdCache=null;

async function getMainSheetId(){
  if(mainSheetIdCache!==null) return mainSheetIdCache;
  const meta=await sheetsReq('GET',`${MAIN_ID}?fields=sheets.properties(sheetId)`);
  const sheetId=meta.sheets?.[0]?.properties?.sheetId;
  if(sheetId===undefined) throw new Error('메인 시트 탭 ID를 확인할 수 없습니다');
  mainSheetIdCache=sheetId;
  return sheetId;
}

function getAppendedRowIdx(result){
  const updatedRange=result?.updates?.updatedRange||'';
  const match=updatedRange.match(/![A-Z]+(\d+)(?::[A-Z]+\d+)?$/i);
  if(!match) throw new Error('추가된 고객 행 번호를 확인할 수 없습니다');
  return Number(match[1]);
}

async function applyDobDateFormat(rowIdx){
  const sheetId=await getMainSheetId();
  await sheetsReq('POST',`${MAIN_ID}:batchUpdate`,{
    requests:[{
      repeatCell:{
        range:{
          sheetId,
          startRowIndex:Number(rowIdx)-1,
          endRowIndex:Number(rowIdx),
          startColumnIndex:9,
          endColumnIndex:10,
        },
        cell:{userEnteredFormat:{numberFormat:{type:'DATE',pattern:'MM/dd/yyyy'}}},
        fields:'userEnteredFormat.numberFormat',
      }
    }]
  });
}

async function renamePlanInfoClient(oldName,newName){
  const result=await sheetsReq('GET',`${DETAIL_ID}/values/PlanInfo!A:A`);
  const rows=result.values||[];
  const oldRows=[];
  const newRows=[];
  rows.forEach((row,index)=>{
    if(index===0) return;
    const value=String(row[0]||'').trim();
    if(value===oldName.trim()) oldRows.push(index+1);
    if(value===newName.trim()) newRows.push(index+1);
  });
  if(newRows.length) throw new Error('새 이름의 PlanInfo 행이 이미 존재합니다');
  if(oldRows.length===0) return;
  if(oldRows.length>1) throw new Error(`기존 이름의 PlanInfo 행이 ${oldRows.length}개입니다`);
  await sheetsReq('PUT',`${DETAIL_ID}/values/PlanInfo!A${oldRows[0]}?valueInputOption=USER_ENTERED`,{values:[[newName]]});
}

async function renameMemoClients(oldName,newName){
  const result=await sheetsReq('GET',`${DETAIL_ID}/values/${encodeURIComponent('상담 이력!B:B')}`);
  const rows=result.values||[];
  const data=[];
  rows.forEach((row,index)=>{
    if(index>0 && String(row[0]||'').trim()===oldName.trim()){
      data.push({range:`'상담 이력'!B${index+1}`,values:[[newName]]});
    }
  });
  if(!data.length) return;
  await sheetsReq('POST',`${DETAIL_ID}/values:batchUpdate`,{valueInputOption:'USER_ENTERED',data});
}

async function saveClient(){
  if(window.__savingClient) return;
  window.__savingClient = true;
  const saveBtn = document.querySelector('.btn.pri[onclick="saveClient()"]');
  if(saveBtn){ saveBtn.disabled = true; saveBtn.style.opacity = '0.6'; }
  try{
  const fname=document.getElementById('f_fname').value.trim();
  const lname=document.getElementById('f_lname').value.trim();
  if(!fname||!lname){alert('First Name과 Last Name은 필수입니다');return;}
  const dobValue=document.getElementById('f_dob').value.trim();
  if(dobValue && !isValidDobInput(dobValue)){
    alert('생년월일을 MM/DD/YYYY 형식으로 확인해 주세요');
    return;
  }

  // 🔧 오류 수정: 클라이언트 이름에서 특수문자 정규화
  // PAK ANNE... 처럼 마침표 등이 포함되면 저장 실패하는 문제 해결
  const fnameClean = fname.replace(/[.\s]+$/, '').trim();  // 끝의 점이나 공백 제거
  const lnameClean = lname.replace(/[.\s]+$/, '').trim();
  const mnameClean = document.getElementById('f_mname').value.trim().replace(/[.\s]+$/, '').trim();
  
  const rowIdx=document.getElementById('eRow').value;
  const existingClient=rowIdx ? clients.find(c=>c.rowIdx===Number(rowIdx)) : null;
  const oldName=existingClient?.name||'';
  const plan=document.getElementById('f_plan').value;
  const mname=mnameClean;
  // 이름 조합: 성 이름 미들
  const name=[lnameClean,fnameClean,mname].filter(Boolean).join(' ');
  const nameChanged=Boolean(rowIdx && oldName && oldName.trim()!==name.trim());
  const oldNameHasOtherClient=nameChanged && clients.some(c=>
    c.rowIdx!==Number(rowIdx) &&
    String(c.no||'').trim()!==String(existingClient?.no||'').trim() &&
    c.name.trim()===oldName.trim()
  );
  if(nameChanged && clients.some(c=>c.rowIdx!==Number(rowIdx) && c.name.trim()===name.trim())){
    if(!confirm('같은 이름의 고객이 이미 있습니다. 서류와 약 정보가 서로 섞일 수 있습니다. 계속할까요?')) return;
  }

  // No(A열) 자동 부여 — 수정 시 기존 번호 유지, 신규 시 최대값+1
  const existingNo=document.getElementById('eNo').value.trim();
  let autoNo;
  if(existingNo){
    autoNo = existingNo;
  } else if(isDemo){
    autoNo = (Math.max(0,...clients.map(c=>parseInt(c.no)||0))+1).toString();
  } else {
    autoNo = await getNextClientNo();
  }

  const baseAddress=document.getElementById('f_address1').value.trim();
  const aptValue=(document.getElementById('apt')?.value||'').trim().toUpperCase();
  const aptPart=aptValue ? (/^(APT|UNIT|#|STE)\b/i.test(aptValue) ? aptValue : 'APT '+aptValue) : '';
  const addressValue=aptPart && !baseAddress.toUpperCase().includes(aptPart.toUpperCase())
    ? (baseAddress+' '+aptPart).trim()
    : baseAddress;

  // A~O 컬럼 순서: no, fname, mname, lname, email, address1, city, zip, phone, plan, prod, memo, ref, (N=에이전트 빈칸), (O=durl 빈칸)
  // A=No  B=First  C=Middle  D=Last   E=Email   F=Address  G=City  H=Zip
  // I=State  J=DOB  K=NextContact  L=Phone1  M=Phone2
  // N=Plan  O=Product  P=Memo  Q=Ref  R=에이전트이름  S=상세URL  T=활성상태  U=상품명
  const vals=[[
    autoNo,
    fnameClean, mname, lnameClean,
    document.getElementById('f_email').value.trim(),                // E
    addressValue,                                                   // F (주소 + Apt/Unit)
    document.getElementById('f_city').value.trim(),                 // G
    document.getElementById('f_zip').value.trim(),                  // H
    document.getElementById('f_state').value.trim().toUpperCase(),  // I
    dobValue,                                                       // J
    document.getElementById('f_next').value.trim(),                 // K
    document.getElementById('f_phone').value.trim(),                // L Phone1
    document.getElementById('f_phone2').value.trim(),               // M Phone2
    plan,                                                           // N
    getProdValue(),                                                 // O
    document.getElementById('f_memo').value.trim(),                 // P
    document.getElementById('f_ref').value,                         // Q TRUE/FALSE
    document.getElementById('f_agent').value.trim(),                // R 에이전트이름
    rowIdx ? (existingClient?.durl||'') : '',                         // S 상세URL
    document.getElementById('eActive')?.value || 'TRUE',             // T 활성상태
    document.getElementById('f_prod_name').value.trim(),              // U 상품명
  ]];

  // PlanInfo 대상 플랜 추가정보 수집
  let piVals=null;
  if(hasPlanInfo(plan)){
    piVals=[[
      name,
      document.getElementById('f_mbi').value.trim(),
      document.getElementById('f_medical_no').value.trim(),
      document.getElementById('f_pcp').value.trim(),
      document.getElementById('f_pcp_phone').value.trim(),
      document.getElementById('f_network').value.trim(),
      document.getElementById('f_group_no').value.trim(),
      getCleanMeds(),
      document.getElementById('f_conditions').value.trim(),
    ]];
  }

  showLoad('저장 중...');
  try{
    let dobFormatError=null;
    let planInfoSaveSucceeded=true;
    let planInfoError=null;
    const renameFailures=[];
    let planInfoRenameSucceeded=true;
    const renameBlockedByOldNameDuplicate=oldNameHasOtherClient;
    if(isDemo){
      // 데모 모드: 메모리에만 저장
      const obj={
        rowIdx:rowIdx?+rowIdx:clients.length+2,
        no:autoNo, fname:fnameClean, mname:mname, lname:lnameClean, name,
        email:vals[0][4], address1:vals[0][5], city:vals[0][6], zip:vals[0][7],
        state:vals[0][8], dob:vals[0][9], next:vals[0][10],
        phone:vals[0][11], phone2:vals[0][12],
        plan:vals[0][13], prod:vals[0][14],
        memo:vals[0][15], ref:vals[0][16],
        agent:vals[0][17]||'',
        durl:vals[0][18]||'', active:vals[0][19]||'TRUE', prodName:vals[0][20]||'', biz:''
      };
      if(rowIdx){const i=clients.findIndex(c=>c.rowIdx===+rowIdx);if(i>=0)clients[i]=obj;}
      else clients.push(obj);
      if(renameBlockedByOldNameDuplicate){
        planInfoRenameSucceeded=false;
        console.warn('고객 이름 연동 건너뜀: 옛 이름의 다른 고객 존재',{oldName,newName:name});
      }else if(nameChanged){
        allPlanInfo.forEach(p=>{if(p.name.trim()===oldName.trim()) p.name=name;});
        allMemos.forEach(m=>{if(m.name.trim()===oldName.trim()) m.name=name;});
      }
      if(piVals && planInfoRenameSucceeded){
        const pi={name,mbi:piVals[0][1],medical_no:piVals[0][2],pcp:piVals[0][3],
          pcp_phone:piVals[0][4],network:piVals[0][5],group_no:piVals[0][6],
          meds:piVals[0][7],conditions:piVals[0][8]};
        const idx=allPlanInfo.findIndex(p=>p.name.trim()===name.trim());
        if(idx>=0) allPlanInfo[idx]=pi; else allPlanInfo.push(pi);
      }
    } else {
      // ── 1. 메인 시트 저장 ──
      let savedRowIdx;
      if(rowIdx){
        // 수정: 해당 행 덮어쓰기
        await sheetsReq('PUT',
          `${MAIN_ID}/values/A${rowIdx}:U${rowIdx}?valueInputOption=USER_ENTERED`,
          {values:vals});
        savedRowIdx=Number(rowIdx);
      } else {
        // 신규: 맨 아래 추가 (%3A = 콜론 URL 인코딩)
        const appendResult=await sheetsReq('POST',
          `${MAIN_ID}/values/A%3AU:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
          {values:vals});
        savedRowIdx=getAppendedRowIdx(appendResult);
      }

      // 이름 기반 연결 정보는 메인 고객 행 저장이 성공한 뒤에만 갱신한다.
      if(renameBlockedByOldNameDuplicate){
        planInfoRenameSucceeded=false;
        console.warn('고객 이름 연동 건너뜀: 옛 이름의 다른 고객 존재',{oldName,newName:name});
      }else if(nameChanged){
        const renameSteps=[
          {label:'서류 폴더',run:()=>renameClientDriveFolder(oldName,name)},
          {label:'약·PCP 정보',run:()=>renamePlanInfoClient(oldName,name)},
          {label:'상담 이력',run:()=>renameMemoClients(oldName,name)},
        ];
        for(const step of renameSteps){
          try{
            await step.run();
          }catch(renameErr){
            renameFailures.push(step.label);
            if(step.label==='약·PCP 정보') planInfoRenameSucceeded=false;
            console.error('고객 이름 연동 실패',{oldName,newName:name,step:step.label,error:renameErr});
          }
        }
      }

      try{
        await applyDobDateFormat(savedRowIdx);
      }catch(formatErr){
        dobFormatError=formatErr;
        console.warn('DOB 날짜 서식 적용 오류:',formatErr.message);
      }

      // ── 2. PlanInfo 시트 저장 ──
      if(piVals && planInfoRenameSucceeded){
        try{
          // PlanInfo 탭 존재 여부 확인 → 없으면 자동 생성
          let planInfoExists = true;
          try{
            await sheetsReq('GET',`${DETAIL_ID}/values/PlanInfo!A1`);
          }catch(e){
            planInfoExists = false;
          }
          if(!planInfoExists){
            // 탭 생성
            await sheetsReq('POST',`${DETAIL_ID}:batchUpdate`,{
              requests:[{addSheet:{properties:{title:'PlanInfo'}}}]
            });
            // 헤더 입력
            await sheetsReq('PUT',
              `${DETAIL_ID}/values/PlanInfo!A1:I1?valueInputOption=USER_ENTERED`,
              {values:[['name','mbi','medical_no','pcp','pcp_phone','network','group_no','meds','conditions']]});
          }

          // 기존 행 검색 — A열 전체 읽기
          const existingRows=await sheetsReq('GET',`${DETAIL_ID}/values/PlanInfo!A:A`);
          const rows=(existingRows.values||[]);
          // 헤더(0번) 제외, 이름 일치 행 찾기
          const matchIdx=rows.findIndex((r,i)=>i>0 && String(r[0]||'').trim()===name.trim());

          if(matchIdx>0){
            // 기존 행 업데이트
            const sheetRow=matchIdx+1;
            await sheetsReq('PUT',
              `${DETAIL_ID}/values/PlanInfo!A${sheetRow}:I${sheetRow}?valueInputOption=USER_ENTERED`,
              {values:piVals});
          } else {
            // 신규 행은 append의 논리 표 감지를 피하고 A열 마지막 데이터 다음 행에 직접 기록
            let lastDataRow=1;
            rows.forEach((r,i)=>{
              if(i>0 && String(r[0]||'').trim()) lastDataRow=i+1;
            });
            const sheetRow=lastDataRow+1;
            await sheetsReq('PUT',
              `${DETAIL_ID}/values/PlanInfo!A${sheetRow}:I${sheetRow}?valueInputOption=USER_ENTERED`,
              {values:piVals});

            const savedRow=await sheetsReq('GET',`${DETAIL_ID}/values/PlanInfo!A${sheetRow}:I${sheetRow}`);
            const savedName=String(savedRow.values?.[0]?.[0]||'').trim();
            if(savedName!==name.trim()){
              throw new Error(`PlanInfo 신규 행 검증 실패 (행 ${sheetRow})`);
            }
          }

          // 로컬 allPlanInfo 즉시 반영
          const localIdx=allPlanInfo.findIndex(p=>p.name.trim()===name.trim());
          const piObj={name,mbi:piVals[0][1],medical_no:piVals[0][2],pcp:piVals[0][3],
            pcp_phone:piVals[0][4],network:piVals[0][5],group_no:piVals[0][6],
            meds:piVals[0][7],conditions:piVals[0][8]};
          if(localIdx>=0) allPlanInfo[localIdx]=piObj; else allPlanInfo.push(piObj);
          if(!renameFailures.length) toast('✅ PlanInfo 저장 완료!');

        } catch(piErr){
          planInfoSaveSucceeded=false;
          planInfoError=piErr;
          if(nameChanged && !renameFailures.includes('약·PCP 정보')) renameFailures.push('약·PCP 정보');
          console.warn('PlanInfo 저장 오류:', piErr.message);
        }
      }else if(piVals && !planInfoRenameSucceeded){
        planInfoSaveSucceeded=false;
      }

      // ── 3. 전체 리로드 ──
      await loadAll();
    }

    if(piVals && planInfoSaveSucceeded) setMedListState(piVals[0][7]);
    const savedAptEl=document.getElementById('apt');
    if(savedAptEl) savedAptEl.value='';
    closeOv('clientModal');
    renderAll();
    if(renameBlockedByOldNameDuplicate){
      toast('⚠️ 같은 이름의 다른 고객이 있어 서류·약 정보·상담 이력은 자동으로 옮기지 않았습니다. 수동으로 확인해 주세요',7000);
    }else if(renameFailures.length){
      toast(`⚠️ 고객 정보는 저장됐으나 ${renameFailures.join('/')} 이름 갱신에 실패했습니다. 관리자 확인이 필요합니다`,6000);
    }else if(planInfoError){
      toast('⚠️ 고객 정보는 저장됐으나 PlanInfo 저장에 실패했습니다: '+planInfoError.message,6000);
    }else if(dobFormatError){
      toast('⚠️ 고객 정보는 저장됐지만 DOB 날짜 서식 적용 실패: '+dobFormatError.message,5000);
    }else{
      toast(rowIdx?'✅ 수정되었습니다':'✅ Google Sheets에 저장됨!');
    }

    // 수정 후 저장 시 → 해당 고객 상세 페이지 자동 갱신
    if(rowIdx){
      const updated = clients.find(c=>c.rowIdx===+rowIdx);
      if(updated) openDetail(updated.rowIdx);
    }

  } catch(e){
    toast('❌ 저장 실패: '+e.message, 5000);
    console.error('saveClient error:', e);
  } finally {
    hideLoad();
  }
  } finally {
    window.__savingClient = false;
    if(saveBtn){ saveBtn.disabled = false; saveBtn.style.opacity = '1'; }
  }
}

async function delClient(rowIdx,name){
  if(!confirm(`"${name}" 고객을 삭제할까요?`))return;
  if(isDemo){clients=clients.filter(c=>c.rowIdx!==rowIdx);renderAll();toast('삭제됨');return;}
  showLoad('삭제 중...');
  try{
    await sheetsReq('POST',`${MAIN_ID}:batchUpdate`,{requests:[{deleteDimension:{range:{sheetId:0,dimension:'ROWS',startIndex:rowIdx-1,endIndex:rowIdx}}}]});
    await loadAll();toast('🗑 삭제되었습니다');
  }catch(e){toast('❌ '+e.message,4000);}
  finally{hideLoad();}
}

// ══════════════════════════════════════
// MEMO
// ══════════════════════════════════════
function openAddMemoFor(name){
  document.getElementById('m_client').value=name;
  document.getElementById('m_client_label').textContent='👤 '+name;
  document.getElementById('m_text').value='';
  document.getElementById('m_type').value='전화 상담';
  document.getElementById('m_date').value=new Date().toISOString().slice(0,10);
  document.getElementById('memoModal').classList.add('on');
}
async function saveMemo(){
  const name=document.getElementById('m_client').value;
  const text=document.getElementById('m_text').value.trim();
  if(!name){alert('고객 정보 오류');return;}
  if(!text){alert('내용을 입력해주세요');return;}
  const type=document.getElementById('m_type').value;
  const date=document.getElementById('m_date').value||new Date().toISOString().slice(0,10);
  const now=new Date();
  const ts=`${String(now.getMonth()+1).padStart(2,'0')}/${String(now.getDate()).padStart(2,'0')}/${now.getFullYear()} ${now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'})}`;
  showLoad('메모 저장 중...');
  try{
    if(!isDemo) await sheetsReq('POST',`${DETAIL_ID}/values/${encodeURIComponent('상담 이력!A:F')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,{values:[[Date.now(),name,type,text,date,ts]]});
    allMemos.unshift({name,type,text,date,ts});
    const ci=clients.findIndex(c=>c.name===name);
    if(ci>=0){
      clients[ci].next=date;
      if(!isDemo){
        const rIdx=clients[ci].rowIdx;
        await sheetsReq('PUT',`${MAIN_ID}/values/K${rIdx}?valueInputOption=USER_ENTERED`,{values:[[date]]});
      }
    }
    closeOv('memoModal');
    renderAll();
    if(document.getElementById('detailPg').style.display === 'block'){
      const c=clients.find(x=>x.name===name);
      if(c) openDetail(c.rowIdx);
    }
    toast('✅ 메모 저장 완료!');
  }catch(e){toast('❌ '+e.message,4000);}
  finally{hideLoad();}
}

// ══════════════════════════════════════
// BIRTHDAY
// ══════════════════════════════════════
function parseDob(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (!s) return null;

  // 표준은 MM/DD/YYYY. 첫 숫자만 12를 초과하면 레거시 DD/MM/YYYY로 해석한다.
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    const [a, b, yyyy] = s.split('/').map(Number);
    const m = a>12 && b<=12 ? b : a;
    const d = a>12 && b<=12 ? a : b;
    return isValidDobDate(m,d,yyyy) ? {m,d,y:yyyy} : null;
  }

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [yyyy, mm, dd] = s.split('-').map(Number);
    return isValidDobDate(mm,dd,yyyy) ? {m:mm,d:dd,y:yyyy} : null;
  }

  // 2자리 연도 처리
  if (/^\d{1,2}\/\d{1,2}\/\d{2}$/.test(s)) {
    const [a, b, yy] = s.split('/').map(Number);
    const yyyy = yy > 30 ? 1900+yy : 2000+yy;
    const m = a>12 && b<=12 ? b : a;
    const d = a>12 && b<=12 ? a : b;
    return isValidDobDate(m,d,yyyy) ? {m,d,y:yyyy} : null;
  }

  // 엑셀 시리얼
  if (/^\d+$/.test(s)) {
    const serial = parseInt(s);
    if (serial > 1000 && serial < 80000) {
      const date = new Date(Date.UTC(1899,11,30) + serial*86400000);
      const result={m:date.getUTCMonth()+1,d:date.getUTCDate(),y:date.getUTCFullYear()};
      return isValidDobDate(result.m,result.d,result.y) ? result : null;
    }
  }
  return null;
}

function isValidDobDate(m,d,y){
  if(!Number.isInteger(m)||!Number.isInteger(d)||!Number.isInteger(y)||y<1||m<1||m>12||d<1) return false;
  const leap=(y%4===0&&y%100!==0)||y%400===0;
  const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
  return d<=days[m-1];
}

function isValidDobInput(raw){
  if(!/^\d{2}\/\d{2}\/\d{4}$/.test(raw)) return false;
  const [m,d,y]=raw.split('/').map(Number);
  return isValidDobDate(m,d,y);
}

function formatDobUS(parsed){
  return String(parsed.m).padStart(2,'0')+'/'+String(parsed.d).padStart(2,'0')+'/'+String(parsed.y).padStart(4,'0');
}
function getBirthdays() {
  return clients.map(c => {
    const parsed = parseDob(c.dob);
    if (!parsed) return null;
    const {m, d, y} = parsed;
    const today = new Date(); today.setHours(0,0,0,0);
    const thisYear = today.getFullYear();
    let bday = new Date(thisYear, m-1, d); bday.setHours(0,0,0,0);
    if (bday < today) bday = new Date(thisYear+1, m-1, d);
    const daysLeft = Math.ceil((bday - today) / 864e5);
    const age = thisYear - y - (bday.getFullYear()===thisYear && bday>today ? 1 : 0);
    return {...c, bdMonth:m, bdDay:d, daysLeft, age};
  }).filter(Boolean).sort((a,b) => a.daysLeft - b.daysLeft);
}
function renderBirthday() {
  const filter = document.getElementById('bdFilter')?.value || '30';
  const all = getBirthdays();
  set('bdToday', all.filter(c=>c.daysLeft===0).length);
  set('bdWeek',  all.filter(c=>c.daysLeft<=7).length);
  set('bdMonth', all.filter(c=>c.daysLeft<=30).length);
  set('zapBdayCnt', all.filter(c=>c.daysLeft<=7).length);
  let data = filter==='all' ? all : all.filter(c=>c.daysLeft<=(+filter||30));
  const el = document.getElementById('bdList');
  if (!clients.some(c=>c.dob)) {
    el.innerHTML = `<div class="dc" style="text-align:center;padding:24px;box-shadow:var(--sh)">
      <p style="font-size:14px;font-weight:600;margin-bottom:8px">생일 정보가 없습니다</p>
      <p style="font-size:13px;color:var(--text2);line-height:1.7">고객 수정(✏️)에서 생일을 입력해주세요</p>
    </div>`;
    return;
  }
  if (!data.length) { el.innerHTML=`<div style="text-align:center;padding:30px;color:var(--text3)">해당 기간 생일 없음</div>`; return; }
  el.innerHTML = data.map(c => {
    const isToday = c.daysLeft === 0;
    const isSoon  = c.daysLeft <= 7;
    const color   = isToday ? 'var(--red)' : isSoon ? 'var(--amber)' : 'var(--green)';
    const ddText  = isToday ? '🎂 오늘!' : `D-${c.daysLeft}`;
    return `<div class="bday-item" style="${isToday?'border-color:var(--red);background:#fff5f5':''}">
      <div class="bday-cake">${isToday?'🎂':'🎈'}</div>
      <div class="bday-meta">
        <div class="bday-name">${c.name}
          ${c.ref==='TRUE'?'<span class="badge bpu" style="font-size:10px;margin-left:4px">리퍼</span>':''}
          ${c.plan?`<span class="badge ${pb(c.plan)}" style="font-size:10px;margin-left:4px">${c.plan}</span>`:''}
        </div>
        <div class="bday-info">📞 ${c.phone||'—'} &nbsp;·&nbsp; 생일: ${c.bdMonth}월 ${c.bdDay}일${c.age?' &nbsp;·&nbsp; 만 '+c.age+'세':''}</div>
      </div>
      <div class="bday-acts">
        ${c.phone?`<a href="tel:${c.phone}" class="btn sm grn">📞</a>`:''}
        <button class="btn sm pri" onclick="openSingleSms('${esc(c.name)}','${c.phone}','birthday')">💬 문자</button>
      </div>
      <div class="bday-dd" style="color:${color}">${ddText}</div>
    </div>`;
  }).join('');
}

// ══════════════════════════════════════
// SMS
// ══════════════════════════════════════
