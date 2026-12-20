import {useEffect,useState} from 'react';
import {request} from '../../api/client';
import '../Processing/Processing.css';

export default function Audit(){
  const[data,setData]=useState({items:[],more:false});const[skip,setSkip]=useState(0);
  const[refresh,setRefresh]=useState(0);const[error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    request(`/api/v1/audit?skip=${skip}&limit=50`).then(result=>{if(active){setData(result);setError('');}})
      .catch(err=>{if(active)setError(err.status===403?'Administrator permission required.':'Unable to load access audit.');});
    return()=>{active=false;};
  },[skip,refresh]);
  return <section className="processing-page"><h1>Access audit</h1>
    <p>Recent authenticated API requests. Route patterns are recorded without request bodies, search queries, tokens or raw record IDs.</p>
    <p>Logs rotate by size. This local audit is not tamper-proof and is separate from review and watchlist change history.</p>
    <button onClick={()=>{setSkip(0);setRefresh(value=>value+1);}}>Refresh audit</button>
    {error&&<p role="alert">{error}</p>}
    <div className="processing-table-wrap"><table><thead><tr><th>Time</th><th>User</th><th>Role</th><th>Method</th><th>Route</th><th>Status</th><th>Duration</th></tr></thead>
      <tbody>{data.items.map((row,index)=><tr key={index}><td>{new Date(row.timestamp).toLocaleString()}</td><td>{row.username}</td><td>{row.role}</td><td>{row.method}</td><td>{row.route}</td><td>{row.status}{!row.completed&&' (incomplete)'}</td><td>{row.elapsed_ms} ms</td></tr>)}</tbody></table></div>
    <div className="processing-actions"><button disabled={!skip} onClick={()=>setSkip(Math.max(0,skip-50))}>Previous</button><span>Page {Math.floor(skip/50)+1}</span><button disabled={!data.more||skip>=10000} onClick={()=>setSkip(skip+50)}>Next</button></div>
  </section>;
}
