
import api from "../lib/api";

export const getStudents = async (page = 0, size = 20) => {
  const response = await api.get("/students", {
    params: { page, size },
  });

  return response.data;
};

export const getStudent = async (rollno) => {
  const response = await api.get(
    `/students/${encodeURIComponent(rollno)}`
  );

  return response.data;
};

export const createStudent = async (student) => {
  const response = await api.post("/students", student);

  return response.data;
};

export const updateStudent = async (rollno, student) => {
  const response = await api.put(
    `/students/${encodeURIComponent(rollno)}`,
    student
  );

  return response.data;
};

export const deleteStudent = async (rollno) => {
  await api.delete(
    `/students/${encodeURIComponent(rollno)}`
  );
};
