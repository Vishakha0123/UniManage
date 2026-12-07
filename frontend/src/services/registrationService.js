import api from "../lib/api";
export const submitRegistration=async data=>(await api.post("/registrations",data)).data;
export const listRegistrations=async()=>(await api.get("/registrations")).data;
export const approveRegistration=async id=>(await api.post(`/registrations/${id}/approve`)).data;
export const rejectRegistration=async(id,reason)=>(await api.post(`/registrations/${id}/reject`,{reason})).data;
