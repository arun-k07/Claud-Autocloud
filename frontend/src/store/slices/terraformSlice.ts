import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { terraformService } from '../../api/terraform.service';
import type { TerraformFile, ComplianceGate, GenerateResponse, PushToScmRequest } from '../../types/api.types';

interface State {
  selectedCloud: string|null; selectedResources: string[]; parameters: Record<string,any>;
  files: TerraformFile[]; gates: ComplianceGate[]; previewFile: string|null; previewContent: string|null;
  generateResult: GenerateResponse|null; pushResult: any;
  status: 'idle'|'loading'|'generating'|'scanning'|'pushing'|'error'; error: string|null;
}

export const fetchFiles    = createAsyncThunk('tf/files',    async (_,{rejectWithValue})=>{ try{const{data}=await terraformService.files();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchGates    = createAsyncThunk('tf/gates',    async (_,{rejectWithValue})=>{ try{const{data}=await terraformService.gates();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const previewFile   = createAsyncThunk('tf/preview',  async (fn:string,{rejectWithValue})=>{ try{const{data}=await terraformService.preview(fn);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const generateTf    = createAsyncThunk('tf/generate', async (d:any,{rejectWithValue})=>{ try{const{data}=await terraformService.generate(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const pushToScm     = createAsyncThunk('tf/push',     async (d:PushToScmRequest,{rejectWithValue})=>{ try{const{data}=await terraformService.pushToScm(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});

const slice = createSlice({ name:'terraform',
  initialState:{ selectedCloud:null, selectedResources:[], parameters:{}, files:[], gates:[], previewFile:null, previewContent:null, generateResult:null, pushResult:null, status:'idle', error:null } as State,
  reducers:{
    setSelectedCloud:     (s,a:PayloadAction<string>)   => { s.selectedCloud=a.payload; s.selectedResources=[]; },
    setSelectedResources: (s,a:PayloadAction<string[]>) => { s.selectedResources=a.payload; },
    setParameters:        (s,a:PayloadAction<Record<string,any>>) => { s.parameters=a.payload; },
    clearPushResult:      (s) => { s.pushResult=null; },
  },
  extraReducers:(b)=>{
    b.addCase(fetchFiles.fulfilled,    (s,a)=>{s.files=a.payload});
    b.addCase(fetchGates.fulfilled,    (s,a)=>{s.gates=a.payload});
    b.addCase(previewFile.pending,     (s,a)=>{s.previewFile=a.meta.arg;s.previewContent=null});
    b.addCase(previewFile.fulfilled,   (s,a)=>{s.previewContent=a.payload.content});
    b.addCase(generateTf.pending,      (s)  =>{s.status='generating';s.generateResult=null});
    b.addCase(generateTf.fulfilled,    (s,a)=>{s.status='idle';s.generateResult=a.payload;s.files=(a.payload.files||[]).map((fn:string)=>({filename:fn,desc:'',lines:0}));s.gates=a.payload.compliance_gates||[]});
    b.addCase(generateTf.rejected,     (s,a)=>{s.status='error';s.error=a.payload as string});
    b.addCase(pushToScm.pending,       (s)  =>{s.status='pushing'});
    b.addCase(pushToScm.fulfilled,     (s,a)=>{s.status='idle';s.pushResult=a.payload});
    b.addCase(pushToScm.rejected,      (s,a)=>{s.status='error';s.error=a.payload as string});
  }
});
export const { setSelectedCloud, setSelectedResources, setParameters, clearPushResult } = slice.actions;
export default slice.reducer;
