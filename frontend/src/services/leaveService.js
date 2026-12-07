
import api from "../lib/api";

export const getLeaves = async (type, page = 0, size = 20) => {
  const response = await api.get(`/leaves/${type}`, {
    params: { page, size },
  });

  return response.data;
};

export const createLeave = async (type, leave) => {
  const response = await api.post(`/leaves/${type}`, leave);
  return response.data;
};

export const deleteLeave = async (type, id) => {
  await api.delete(`/leaves/${type}/${id}`);
};
