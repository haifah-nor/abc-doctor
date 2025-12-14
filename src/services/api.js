import { API_BASE_URL, ENDPOINTS } from './constants';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
};

// API functions
export const login = async (email, password) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Login error:', error);
    return { 
      success: false, 
      error: error.message || 'Login failed. Please try again.' 
    };
  }
};

export const getDoctorAppointments = async (doctorId, clinic, date) => {
  try {
    const url =
      `${ENDPOINTS.DOCTOR_APPOINTMENTS}?doctor_id=${doctorId}` +
      `&clinic=${clinic}` +
      `&date=${date}`;

    const res = await fetch(url, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    const data = await res.json();
    return data;
  } catch (err) {
    console.error("getDoctorAppointments error", err);
    return { success: false, error: err.message || "Network error" };
  }
};

export const getPatientInfo = async (patientId, clinicId) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/patients/${patientId}?clinic=${clinicId}`,
      {
        method: 'GET',
        headers: getAuthHeaders(),
      }
    );
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error fetching patient info:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to fetch patient information' 
    };
  }
};

export const getPatientMedicalRecords = async (patientId, clinicId, doctorId) => {
  try {
    // Use path parameter format (like Postman)
    const response = await fetch(
      `${API_BASE_URL}/medical-records/${patientId}?clinic=${clinicId}&doctor_id=${doctorId}`,
      {
        method: 'GET',
        headers: getAuthHeaders(),
      }
    );
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error fetching medical records:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to fetch medical records' 
    };
  }
};

export const createMedicalRecord = async (recordData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/medical-records`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(recordData),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error creating medical record:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to create medical record' 
    };
  }
};

// Helper function to consolidate medical records
export const consolidateMedicalRecords = (records) => {
  if (!records || !Array.isArray(records)) return [];
  
  // Sort records by record_date (newest first) to process most recent first
  const sortedRecords = [...records].sort((a, b) => {
    return new Date(b.record_date || b.created_at) - new Date(a.record_date || a.created_at);
  });
  
  // Process each record individually
  const processedRecords = sortedRecords.map(record => {
    const processedRecord = {
      record_id: record.record_id,
      appointment_id: record.appointment_id,
      record_date: record.record_date || record.created_at,
      diagnosis_note: record.diagnosis_note || '',
      prescriptions: [],
      procedures: []
    };
    
    // Check if this record has prescription fields
    if (record.medicine_name) {
      processedRecord.prescriptions.push({
        medicine_name: record.medicine_name,
        dosage: record.dosage || '',
        frequency: record.frequency || '',
        duration: record.duration || ''
      });
    }
    
    // Check if this record has procedure fields
    if (record.procedure_name) {
      processedRecord.procedures.push({
        procedure_name: record.procedure_name,
        procedure_notes: record.procedure_notes || ''
      });
    }
    
    // Handle array prescriptions if present
    if (record.prescriptions && Array.isArray(record.prescriptions)) {
      processedRecord.prescriptions.push(...record.prescriptions);
    }
    
    // Handle stringified prescriptions
    if (record.prescriptions && typeof record.prescriptions === 'string') {
      try {
        const parsed = JSON.parse(record.prescriptions);
        if (Array.isArray(parsed)) {
          processedRecord.prescriptions.push(...parsed);
        }
      } catch (error) {
        console.error('Error parsing prescriptions:', error);
      }
    }
    
    // Handle array procedures if present
    if (record.procedures && Array.isArray(record.procedures)) {
      processedRecord.procedures.push(...record.procedures);
    }
    
    // Handle stringified procedures
    if (record.procedures && typeof record.procedures === 'string') {
      try {
        const parsed = JSON.parse(record.procedures);
        if (Array.isArray(parsed)) {
          processedRecord.procedures.push(...parsed);
        }
      } catch (error) {
        console.error('Error parsing procedures:', error);
      }
    }
    
    return processedRecord;
  });
  
  return processedRecords;
};