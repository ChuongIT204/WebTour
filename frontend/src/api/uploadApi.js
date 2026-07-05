import axiosClient from "./axiosClient";

export function uploadTourImage(file) {
  const formData = new FormData();
  formData.append("image", file);

  return axiosClient.post("/uploads/tours", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
}
