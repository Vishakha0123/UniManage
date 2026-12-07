import {useEffect,useState} from "react";
import {useNavigate} from "react-router-dom";
import {getCurrentUser} from "../../services/authService";
import {supabase} from "../../lib/supabase";
import AuthShell,{primary} from "./AuthShell";
export default function PortalHome(){const [profile,P]=useState(null),[error,E]=useState("");const nav=useNavigate();useEffect(()=>{let live=true;getCurrentUser().then(u=>{if(live)P(u.profile)}).catch(()=>{if(live)E("Unable to load profile")});return()=>{live=false}},[]);return <AuthShell title={profile?.role==="teacher"?"Faculty portal":"Student portal"}><p role="alert">{error}</p>{profile&&<><h2 className="text-xl font-bold">Welcome, {profile.full_name}</h2><p className="mt-3">University ID: {profile.student_rollno||profile.faculty_empid}</p><p className="mt-3">Your account is approved. Academic modules will be added in the next stage.</p></>}<button className={primary+" mt-5"} onClick={async()=>{const {error}=await supabase.auth.signOut();if(error)E("Unable to sign out");else nav("/login",{replace:true})}}>Sign out</button></AuthShell>}
