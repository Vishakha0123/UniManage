
import api from "../lib/api";

export const getStudentProfile = async () => {
  const response = await api.get("/portal/student/profile");
  return response.data;
};

export const getFacultyProfile = async () => {
  const response = await api.get("/portal/faculty/profile");
  return response.data;
};

export const getMyExamResults = async () => {
  const response = await api.get("/portal/student/examinations");
  return response.data;
};

export const getMyFeeDetails = async () => {
  const response = await api.get("/portal/student/fees");
  return response.data;
};

export const getMyLeaves = async () => {
  const response = await api.get("/portal/leaves");
  return response.data;
};

export const applyForLeave = async (leaveData) => {
  const response = await api.post("/portal/leaves", leaveData);
  return response.data;
};

export const reviewLeave = async (type, id, status) => {
  const response = await api.patch(
    `/portal/leaves/${type}/${id}/review`,
    { status }
  );

  return response.data;
};
