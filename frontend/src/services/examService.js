
import api from "../lib/api";

export const saveExam = async (exam) => {
  await api.post("/examinations", exam);
};

export const getResults = async (rollno) => {
  const response = await api.get(
    `/examinations/${encodeURIComponent(rollno)}`
  );

  return response.data;
};
