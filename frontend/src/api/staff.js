import apiClient from './axiosClient';

export const getStaff = () => apiClient.get('/staff/');

export const bootstrapStaff = (source, staff) =>
  apiClient.post('/staff/bootstrap/', { source, staff });

export const createStaff = (staff) => apiClient.post('/staff/', staff);

export const updateStaff = (id, staff) =>
  apiClient.patch(`/staff/${encodeURIComponent(id)}/`, staff);
