
import api from "../lib/api";

export const getFacultyList = async (page = 0, size = 20) => {
  const response = await api.get("/faculty", {
    params: { page, size },
  });

  return response.data;
};

export const getFaculty = async (empid) => {
  const response = await api.get(
    `/faculty/${encodeURIComponent(empid)}`
  );

  return response.data;
};

export const createFaculty = async (faculty) => {
  const response = await api.post("/faculty", faculty);
  return response.data;
};

export const updateFaculty = async (empid, faculty) => {
  const response = await api.put(
    `/faculty/${encodeURIComponent(empid)}`,
    faculty
  );

  return response.data;
};

export const deleteFaculty = async (empid) => {
  await api.delete(
    `/faculty/${encodeURIComponent(empid)}`
  );
};

