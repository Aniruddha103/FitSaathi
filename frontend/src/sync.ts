import type {Snapshot} from './backup.ts'

export type State='Saved'|'Saving…'|'Offline'|'Conflict'
export type Write=(value:Snapshot,version:string|null)=>Promise<string|null>

// Serialize writes and coalesce edits made while a request is in flight.
export function writer(version:string|null,write:Write,status:(value:State)=>void){
  let pending:Snapshot|undefined
  let running=false
  let conflict=false
  async function flush(){
    if(running||conflict||!pending)return
    running=true
    status('Saving…')
    try{
      while(pending){
        const next:Snapshot=pending
        const result=await write(next,version)
        if(!result){conflict=true;status('Conflict');return}
        version=result
        if(next===pending)pending=undefined
      }
      status('Saved')
    }catch{status('Offline')}
    finally{running=false}
  }
  return {save(value:Snapshot){pending=value;return flush()},retry:flush,dirty:()=>!!pending}
}
