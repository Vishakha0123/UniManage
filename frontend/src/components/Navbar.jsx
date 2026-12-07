import { useState } from "react";
import { Link } from "react-router-dom";
import { GraduationCap, ArrowUpRight, Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ThemeToggle from "./ui/ThemeToggle";
const links = [{name:"Home",href:"#home"},{name:"Features",href:"#features"},{name:"About",href:"#about"}];
export default function Navbar(){
 const [open,setOpen]=useState(false);
 const [active,setActive]=useState("Home");
 return <header className="sticky top-0 z-50 px-4 py-3 sm:px-6 lg:px-8">
 <motion.nav initial={{opacity:0,y:-12}} animate={{opacity:1,y:0}} className="glass-panel mx-auto max-w-[1600px] rounded-2xl px-4 py-3 shadow-soft lg:rounded-full lg:px-8">
 <div className="flex items-center justify-between gap-2">
 <Link to="/" onClick={()=>{setActive("Home");setOpen(false);window.scrollTo({top:0});}} className="flex items-center gap-2 font-display text-lg font-extrabold sm:text-xl"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white sm:h-11 sm:w-11"><GraduationCap size={23}/></span>UniManage<span className="-ml-2 text-indigo-500">.</span></Link>
 <div className="hidden gap-1 rounded-full bg-[var(--app-muted)] p-1 lg:flex">{links.map(item=><a key={item.name} href={item.href} onClick={()=>setActive(item.name)} className={`relative rounded-full px-6 py-2.5 text-sm font-medium ${active===item.name?"text-indigo-600 dark:text-indigo-300":"text-[var(--app-secondary)] hover:text-indigo-500"}`}>{active===item.name&&<motion.span layoutId="navbar-active" className="absolute inset-0 rounded-full bg-[var(--app-surface)] shadow-sm"/>}<span className="relative">{item.name}</span></a>)}</div>
 <div className="flex items-center gap-2 sm:gap-4"><ThemeToggle/><Link to="/register" className="hidden text-sm font-semibold text-indigo-500 lg:block">Register</Link><Link to="/login" className="hidden items-center gap-2 rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 lg:flex">Sign in <ArrowUpRight size={16}/></Link><button type="button" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} onClick={()=>setOpen(!open)} className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--app-muted)] lg:hidden">{open?<X size={20}/>:<Menu size={20}/>}</button></div></div>
 <AnimatePresence>{open&&<motion.div initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden lg:hidden"><div className="mt-4 space-y-2 border-t border-[var(--app-border)] pt-4">{links.map(item=><a key={item.name} href={item.href} onClick={()=>{setActive(item.name);setOpen(false)}} className="block rounded-xl px-4 py-3 text-sm hover:bg-[var(--app-muted)]">{item.name}</a>)}<Link to="/register" className="block rounded-xl border p-3 text-center text-sm">Register</Link><Link to="/login" className="block rounded-xl bg-indigo-600 py-3 text-center text-sm font-semibold text-white">Sign in</Link></div></motion.div>}</AnimatePresence>
 </motion.nav></header>
}
