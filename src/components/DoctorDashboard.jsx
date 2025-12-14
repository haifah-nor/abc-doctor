// src/components/DoctorDashboard.jsx
import React, { useEffect, useState } from 'react';
import {
  getDoctorAppointments,
  getPatientInfo,
  getPatientMedicalRecords,
  createMedicalRecord,
  consolidateMedicalRecords
} from '../services/api';
import MedicalRecordForm from './MedicalRecordForm';
import '../App.css';
import { useNavigate } from 'react-router-dom';

const DoctorDashboard = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(user || null);
  const [appointments, setAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [patientInfo, setPatientInfo] = useState(null);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showMedicalRecordForm, setShowMedicalRecordForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load doctor from localStorage if prop missing
  useEffect(() => {
    if (!doctor) {
      const userJson = localStorage.getItem('user');
      if (userJson) {
        try {
          const parsed = JSON.parse(userJson);
          setDoctor(parsed);
        } catch (err) {
          console.warn('Failed to parse user from storage', err);
        }
      }
    }
  }, [doctor]);

  // Fetch appointments
  useEffect(() => {
    if (doctor) fetchAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor, selectedDate]);

  const fetchAppointments = async () => {
    if (!doctor) return;
    setLoading(true);
    setError(null);
    setSelectedAppointment(null);
    setPatientInfo(null);
    setMedicalRecords([]);

    try {
      const response = await getDoctorAppointments(doctor.staff_id, doctor.clinic_id, selectedDate);

      if (response && response.success) {
        let appts = response.appointments || [];
        appts = appts.slice().sort((a, b) => {
          const ta = new Date(a.appointment_datetime).getTime();
          const tb = new Date(b.appointment_datetime).getTime();
          return ta - tb;
        });
        setAppointments(appts);
      } else if (Array.isArray(response)) {
        const appts = response.slice().sort((a, b) => new Date(a.appointment_datetime) - new Date(b.appointment_datetime));
        setAppointments(appts);
      } else {
        setAppointments([]);
        setError(response?.error || response?.message || 'No appointments found');
      }
    } catch (err) {
      console.error('fetchAppointments error', err);
      setError(err.message || 'Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleAppointmentSelect = async (appointment) => {
    setSelectedAppointment(appointment);
    setPatientInfo(null);
    setMedicalRecords([]);
    setError(null);

    try {
      // Fetch patient info
      const patientRes = await getPatientInfo(appointment.patient_id, doctor.clinic_id);
      if (patientRes && patientRes.success && patientRes.patient) {
        setPatientInfo(patientRes.patient);
      } else if (patientRes && patientRes.patient) {
        setPatientInfo(patientRes.patient);
      } else if (patientRes && patientRes.full_name) {
        setPatientInfo(patientRes);
      }

      // Fetch medical records
      const recordsRes = await getPatientMedicalRecords(appointment.patient_id, doctor.clinic_id, doctor.staff_id);
      if (recordsRes && recordsRes.success) {
        const consolidated = consolidateMedicalRecords(recordsRes.records || recordsRes.data || []);
        consolidated.sort((a, b) => {
          const ta = a.record_date ? new Date(a.record_date).getTime() : 0;
          const tb = b.record_date ? new Date(b.record_date).getTime() : 0;
          return tb - ta;
        });
        setMedicalRecords(consolidated);
      } else if (Array.isArray(recordsRes)) {
        const consolidated = consolidateMedicalRecords(recordsRes);
        consolidated.sort((a, b) => (b.record_date ? new Date(b.record_date) : 0) - (a.record_date ? new Date(a.record_date) : 0));
        setMedicalRecords(consolidated);
      }
    } catch (err) {
      console.error('handleAppointmentSelect error', err);
      setError(err.message || 'Failed to load patient data');
    }
  };

  // Handle saving medical record
  const handleSaveMedicalRecord = async (recordData) => {
    setIsSaving(true);
    try {
      const res = await createMedicalRecord(recordData);
      if (res && res.success) {
        alert('Medical record saved successfully!');
        setShowMedicalRecordForm(false);
        
        // Refresh data
        fetchAppointments();
        
        // Refresh medical records
        const recordsRes = await getPatientMedicalRecords(
          selectedAppointment.patient_id, 
          doctor.clinic_id, 
          doctor.staff_id
        );
        if (recordsRes && recordsRes.success) {
          const consolidated = consolidateMedicalRecords(recordsRes.records || []);
          consolidated.sort((a, b) => (b.record_date ? new Date(b.record_date) : 0) - (a.record_date ? new Date(a.record_date) : 0));
          setMedicalRecords(consolidated);
        }
      } else {
        throw new Error(res.error || res.message || 'Failed to save medical record');
      }
    } catch (err) {
      console.error('Error saving medical record:', err);
      alert(`Error saving medical record: ${err.message || err}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Helper functions
  const calculateAge = (birthDate) => {
    if (!birthDate) return 'N/A';
    try {
      const today = new Date();
      const birth = new Date(birthDate);
      let age = today.getFullYear() - birth.getFullYear();
      const monthDiff = today.getMonth() - birth.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      return age;
    } catch {
      return 'N/A';
    }
  };

  const formatDateTime = (dateTimeString) => {
    if (!dateTimeString) return 'N/A';
    try {
      const date = new Date(dateTimeString);
      return date.toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateTimeString;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const handleLogout = () => {
    if (onLogout) onLogout();
    navigate('/login');
  };

  return (
    <div className="doctor-dashboard-container">
      <header className="doctor-header">
        <div>
          <h1 className="header-title">Doctor Dashboard</h1>
          <p className="header-subtitle">
            {doctor?.clinic_id === 'MNL' ? ' Manila Clinic' : ' Cagayan de Oro Clinic'}
          </p>
          <p className="header-subtitle">
            Welcome, <strong>{doctor?.full_name}</strong> | {doctor?.specialization || ''}
          </p>
        </div>

        <div className="header-actions">
          <input
            type="date"
            className="date-filter"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            title="Filter by date"
          />
          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <div className="appointments-layout">
        {/* Left Panel - Appointments List */}
        <div className="appointments-list">
          <div className="section-header">
            <h2 className="section-title">Appointments</h2>
          </div>

          {error && (
            <div className="error-state">
              <p>{error}</p>
              <button className="retry-button" onClick={fetchAppointments}>Retry</button>
            </div>
          )}

          {!doctor ? (
            <div className="empty-state">
              <p>Doctor information missing. Please login again.</p>
              <button className="retry-button" onClick={() => { localStorage.removeItem('token'); navigate('/login'); }}>Go to Login</button>
            </div>
          ) : loading ? (
            <div className="loading-state"><p>Loading appointments...</p></div>
          ) : appointments.length === 0 ? (
            <div className="empty-state">
              <p>No appointments found for {selectedDate}</p>
              <button className="retry-button" onClick={fetchAppointments}>Refresh</button>
            </div>
          ) : (
            <div className="appointments-container">
              {appointments.map((appointment) => (
                <div
                  key={appointment.appointment_id}
                  className={`appointment-card ${selectedAppointment?.appointment_id === appointment.appointment_id ? 'selected-appointment' : ''}`}
                  onClick={() => handleAppointmentSelect(appointment)}
                >
                  <div className="appointment-info">
                    <h3 className="patient-name">{appointment.patient_name || 'Unknown Patient'}</h3>
                    <p className="appointment-time">{formatDateTime(appointment.appointment_datetime)}</p>
                    <div className="appointment-details">
                      <span className="amount">₱{appointment.amount_to_pay || '0'}</span>
                    </div>
                  </div>
                  <div className={`status-display ${
                    appointment.appointment_status === 'Completed' ? 'completed-display' :
                    appointment.appointment_status === 'Cancelled' ? 'cancelled-display' : 'scheduled-display'
                  }`}>
                    <span className="status-text">{appointment.appointment_status || 'Scheduled'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Panel - Patient Details */}
        <div className="appointment-form-container">
          {selectedAppointment ? (
            <>
              <div className="patient-demographics">
                <h2 className="section-title">Patient Information</h2>
                {patientInfo ? (
                  <div className="demographics-grid">
                    <div className="demographic-item"><span className="demographic-label">Name:</span><span className="demographic-value">{patientInfo.full_name}</span></div>
                    <div className="demographic-item"><span className="demographic-label">Age:</span><span className="demographic-value">{calculateAge(patientInfo.birth_date)} years</span></div>
                    <div className="demographic-item"><span className="demographic-label">Gender:</span><span className="demographic-value">{patientInfo.gender === 'M' ? 'Male' : patientInfo.gender === 'F' ? 'Female' : patientInfo.gender || 'N/A'}</span></div>
                    <div className="demographic-item"><span className="demographic-label">Date of Birth:</span><span className="demographic-value">{formatDate(patientInfo.birth_date)}</span></div>
                    <div className="demographic-item"><span className="demographic-label">Contact:</span><span className="demographic-value">{patientInfo.contact_no || 'Not provided'}</span></div>
                    <div className="demographic-item"><span className="demographic-label">Address:</span><span className="demographic-value">{patientInfo.address || 'Not provided'}</span></div>
                  </div>
                ) : (
                  <div className="loading-state"><p>Loading patient information...</p></div>
                )}
              </div>

              {/* Single Action Button */}
              {selectedAppointment?.appointment_status !== 'Completed' && (
                <div className="action-buttons">
                  <button 
                    className="action-button diagnosis-button"
                    onClick={() => setShowMedicalRecordForm(true)}
                  >
                    Add Medical Record
                  </button>
                </div>
              )}

              {selectedAppointment?.appointment_status === 'Completed' && (
                <div className="completed-badge" style={{ marginBottom: '1.5rem' }}>Appointment Completed</div>
              )}

              {/* Medical Records Section */}
              <div className="form-section">
                <h2 className="section-title">Medical Records</h2>
                {medicalRecords.length > 0 ? (
                  <div className="medical-records-list">
                    {medicalRecords.map((record, index) => (
                      <div key={record.record_id || index} className="medical-record-card">
                        <div className="record-header">
                          <h3 className="record-date">{formatDate(record.record_date)}</h3>
                        </div>
                        <div className="record-content">
                          {record.diagnosis_note && (<p className="diagnosis"><strong>Diagnosis:</strong> {record.diagnosis_note}</p>)}
                          {record.prescriptions && record.prescriptions.length > 0 && (
                            <div className="prescriptions"><strong>Prescriptions:</strong>
                              <ul>
                                {record.prescriptions.map((p, i) => p.medicine_name && (
                                  <li key={i}>{p.medicine_name} - {p.dosage} ({p.frequency || 'N/A'}) for {p.duration || 'N/A'}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {record.procedures && record.procedures.length > 0 && (
                            <div className="procedures"><strong>Procedures:</strong>
                              <ul>
                                {record.procedures.map((pr, i) => pr.procedure_name && (
                                  <li key={i}>{pr.procedure_name} - {pr.procedure_notes}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state"><p>No medical records found for this patient</p></div>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h2>Select an appointment to view patient details</h2>
              <p>Choose an appointment from the list on the left to begin.</p>
            </div>
          )}
        </div>
      </div>

      {/* Medical Record Form Modal */}
      {showMedicalRecordForm && selectedAppointment && doctor && (
        <MedicalRecordForm
          appointment={selectedAppointment}
          doctor={doctor}
          patientInfo={patientInfo}
          onSave={handleSaveMedicalRecord}
          onCancel={() => setShowMedicalRecordForm(false)}
          isSaving={isSaving}
        />
      )}
    </div>
  );
};

export default DoctorDashboard;