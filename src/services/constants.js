// src/services/constants.js
export const API_BASE_URL = 'https://03ad2bxpwi.execute-api.ap-southeast-1.amazonaws.com/prod';

export const ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/login`,
  DOCTOR_APPOINTMENTS: `${API_BASE_URL}/appointments`,
  PATIENT_INFO: `${API_BASE_URL}/patients`, 
  PATIENT_MEDICAL_RECORDS: `${API_BASE_URL}/medical-records`, 
  CREATE_MEDICAL_RECORD: `${API_BASE_URL}/medical-records`
};
