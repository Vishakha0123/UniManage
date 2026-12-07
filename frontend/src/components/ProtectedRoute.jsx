import {useEffect,useState} from "react";
import PageSkeleton from "./ui/PageSkeleton";
import {Navigate} from "react-router-dom";
import {supabase} from "../lib/supabase";
import {getCurrentUser,destination} from "../services/authService";
export default function ProtectedRoute({children,role="admin"}){
 const [state,setState]=useState({loading:true});
 useEffect(()=>{let active=true,seq=0;async function check(){const n=++seq;try{const {data,error}=await supabase.auth.getSession();if(error)throw error;const user=data.session?await getCurrentUser():null;if(active&&n===seq)setState({user});}catch{if(active&&n===seq)setState({error:true});}}
 const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{if(active){++seq;setState({loading:true});setTimeout(()=>{if(active)check()},0)}});check();return()=>{active=false;subscription.unsubscribe()};},[]);
 if(state.loading)return <PageSkeleton fullScreen label="Verifying access" />;
 if(state.error)return <div className="p-8">Unable to verify access. <button onClick={()=>window.location.reload()}>Retry</button></div>;
 if(!state.user)return <Navigate to="/login" replace/>;
 const p=state.user.profile;if(p?.account_status!=="approved"||p.role!==role)return <Navigate to={destination(state.user)} replace/>;
 return children;
}
