
import api from "../lib/api";

export const getFeeStructures = async () => {
  const response = await api.get("/fees/structures");
  return response.data;
};

export const getPayments = async (
  page = 0,
  size = 20,
  rollno = ""
) => {
  const response = await api.get("/fees/payments", {
    params: {
      page,
      size,
      ...(rollno ? { rollno } : {}),
    },
  });

  return response.data;
};

export const recordPayment = async (payment) => {
  await api.post("/fees/payments", payment);
};
