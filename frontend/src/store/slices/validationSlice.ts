import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { validationService } from '../../api/validation.service';

export interface ValidationStage {
  name: string; status: 'pending'|'running'|'success'|'warning'|'failed'|'skipped';
  duration?: number; logs: string[]; errors: string[]; warnings: string[];
}
interface ValidationState {
  jobId: string|null; stages: ValidationStage[];
  overallStatus: 'idle'|'running'|'passed'|'failed';
  startedAt: string|null; finishedAt: string|null;
  status: 'idle'|'loading'|'error'; error: string|null;
}
const STAGE_NAMES = ['terraform fmt','terraform validate','tflint','checkov','terrascan','terratest','terraform plan','terraform apply'];
const initialStages = (): ValidationStage[] => STAGE_NAMES.map(name => ({ name, status:'pending', logs:[], errors:[], warnings:[] }));

export const runValidation  = createAsyncThunk('val/run',     async (jobId:string|undefined, {rejectWithValue}) => { try{const{data}=await validationService.run(jobId);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchResults   = createAsyncThunk('val/results', async (jobId:string, {rejectWithValue}) => { try{const{data}=await validationService.getResults(jobId);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchLatest    = createAsyncThunk('val/latest',  async (_,{rejectWithValue}) => { try{const{data}=await validationService.getLatest();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});

const slice = createSlice({ name:'validation',
  initialState:{ jobId:null, stages:initialStages(), overallStatus:'idle', startedAt:null, finishedAt:null, status:'idle', error:null } as ValidationState,
  reducers:{
    updateStage:(s, a:PayloadAction<{index:number;stage:Partial<ValidationStage>}>)=>{
      Object.assign(s.stages[a.payload.index], a.payload.stage);
    },
    appendLog:(s, a:PayloadAction<{index:number;log:string}>)=>{ s.stages[a.payload.index].logs.push(a.payload.log); },
    resetValidation:(s)=>{ s.stages=initialStages(); s.overallStatus='idle'; s.jobId=null; s.startedAt=null; s.finishedAt=null; },
  },
  extraReducers:(b)=>{
    b.addCase(runValidation.pending,   (s)=>{s.status='loading';s.stages=initialStages();s.overallStatus='running';s.startedAt=new Date().toISOString();});
    b.addCase(runValidation.fulfilled, (s,a:any)=>{s.status='idle';s.jobId=a.payload.job_id;if(a.payload.stages)s.stages=a.payload.stages;s.overallStatus=a.payload.overall_status||'passed';s.finishedAt=new Date().toISOString();});
    b.addCase(runValidation.rejected,  (s,a)=>{s.status='error';s.error=a.payload as string;s.overallStatus='failed';});
    b.addCase(fetchResults.fulfilled,  (s,a:any)=>{if(a.payload.stages)s.stages=a.payload.stages;s.overallStatus=a.payload.overall_status;s.jobId=a.payload.job_id;});
    b.addCase(fetchLatest.fulfilled,   (s,a:any)=>{if(a.payload.stages)s.stages=a.payload.stages;s.overallStatus=a.payload.overall_status||'idle';s.jobId=a.payload.job_id;});
  },
});
export const { updateStage, appendLog, resetValidation } = slice.actions;
export default slice.reducer;
