import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { integrationsService } from '../../api/integrations.service';
import { scmService } from '../../api/scm.service';
import { servicenowService } from '../../api/servicenow.service';
import type { Integration, ScmConnection, ServiceNowConfig } from '../../types/api.types';

interface State { integrations:Integration[]; scmConnections:ScmConnection[]; snowConfig:ServiceNowConfig|null; status:'idle'|'loading'|'error'; testResults:Record<string,any>; error:string|null; }

export const fetchIntegrations = createAsyncThunk('int/list',    async (_,{rejectWithValue})=>{ try{const{data}=await integrationsService.list();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const createIntegration = createAsyncThunk('int/create',  async (d:any,{rejectWithValue})=>{ try{const{data}=await integrationsService.create(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const removeIntegration = createAsyncThunk('int/delete',  async (id:string,{rejectWithValue})=>{ try{await integrationsService.remove(id);return id;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const testIntegration   = createAsyncThunk('int/test',    async (id:string,{rejectWithValue})=>{ try{const{data}=await integrationsService.test(id);return{id,...data};}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const toggleIntegration = createAsyncThunk('int/toggle',  async ({id,enable}:{id:string;enable:boolean},_)=>{ if(enable) await integrationsService.enable(id); else await integrationsService.disable(id); return{id,enable};});
export const fetchScmConnections = createAsyncThunk('scm/list',  async (_,{rejectWithValue})=>{ try{const{data}=await scmService.list();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const createScmConnection = createAsyncThunk('scm/create',async (d:any,{rejectWithValue})=>{ try{const{data}=await scmService.create(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const removeScmConnection = createAsyncThunk('scm/delete',async (id:string,{rejectWithValue})=>{ try{await scmService.remove(id);return id;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const testScmConnection   = createAsyncThunk('scm/test',  async (id:string,{rejectWithValue})=>{ try{const{data}=await scmService.test(id);return{id,...data};}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const fetchSnowConfig     = createAsyncThunk('snow/get',  async (_,{rejectWithValue})=>{ try{const{data}=await servicenowService.getConfig();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const saveSnowConfig      = createAsyncThunk('snow/save', async (d:any,{rejectWithValue})=>{ try{const{data}=await servicenowService.saveConfig(d);return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});
export const testSnowConfig      = createAsyncThunk('snow/test', async (_,{rejectWithValue})=>{ try{const{data}=await servicenowService.test();return data;}catch(e:any){return rejectWithValue(e.response?.data?.detail||'Failed');}});

const slice = createSlice({ name:'integrations', initialState:{integrations:[],scmConnections:[],snowConfig:null,status:'idle',testResults:{},error:null} as State,
  reducers:{},
  extraReducers:(b)=>{
    b.addCase(fetchIntegrations.fulfilled, (s,a)=>{s.integrations=a.payload;s.status='idle'});
    b.addCase(createIntegration.fulfilled, (s,a)=>{s.integrations.push(a.payload)});
    b.addCase(removeIntegration.fulfilled, (s,a)=>{s.integrations=s.integrations.filter(i=>i.id!==a.payload)});
    b.addCase(testIntegration.fulfilled,   (s,a:any)=>{s.testResults[a.payload.id]=a.payload});
    b.addCase(toggleIntegration.fulfilled, (s,a:any)=>{const i=s.integrations.find(x=>x.id===a.payload.id);if(i)i.enabled=a.payload.enable});
    b.addCase(fetchScmConnections.fulfilled,(s,a)=>{s.scmConnections=a.payload});
    b.addCase(createScmConnection.fulfilled,(s,a)=>{s.scmConnections.push(a.payload)});
    b.addCase(removeScmConnection.fulfilled,(s,a)=>{s.scmConnections=s.scmConnections.filter(i=>i.id!==a.payload)});
    b.addCase(fetchSnowConfig.fulfilled,    (s,a)=>{s.snowConfig=a.payload});
    b.addCase(saveSnowConfig.fulfilled,     (s,a)=>{s.snowConfig=a.payload});
    b.addCase(testSnowConfig.fulfilled,     (s,a:any)=>{s.testResults['servicenow']=a.payload});
  }
});
export default slice.reducer;
