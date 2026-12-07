import {useEffect,useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {supabase} from "../../lib/supabase";
import {getCurrentUser,destination} from "../../services/authService";
import AuthShell from "./AuthShell";
export default function AuthCallbackPage(){const nav=useNavigate();const [error,E]=useState("");useEffect(()=>{let live=true;(async()=>{try{const {data,error}=await supabase.auth.getSession();if(error||!data.session)throw new Error();const user=await getCurrentUser();if(live)nav(destination(user),{replace:true})}catch{if(live)E("Confirmation could not be completed. Sign in after verifying your email, or request a new link.")}})();return()=>{live=false}},[nav]);return <AuthShell title="Email confirmation"><p>{error||"Verifying your account..."}</p><Link to="/login" className="text-indigo-500">Sign in</Link></AuthShell>}
