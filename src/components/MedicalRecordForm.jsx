import React, { useState } from 'react';

const MedicalRecordForm = ({ 
  appointment, 
  doctor, 
  patientInfo, 
  onSave, 
  onCancel, 
  isSaving 
}) => {
  // Form states
  const [diagnosisNote, setDiagnosisNote] = useState('');
  const [prescriptions, setPrescriptions] = useState([{ 
    medicine_name: '', 
    dosage: '', 
    dosage_unit: 'mg',
    frequency: '', 
    duration: '',
    duration_unit: 'days'
  }]);
  const [procedures, setProcedures] = useState([{ procedure_name: '', notes: '' }]);
  const [errors, setErrors] = useState({});

  // Unit options for dropdowns
  const dosageUnits = [
    { value: 'mg', label: 'mg' },
    { value: 'g', label: 'g' },
    { value: 'ml', label: 'ml' },
    { value: 'units', label: 'units' },
    { value: 'tablet', label: 'tablet(s)' },
    { value: 'capsule', label: 'capsule(s)' },
    { value: 'puff', label: 'puff(s)' },
    { value: 'drop', label: 'drop(s)' }
  ];

  const durationUnits = [
    { value: 'days', label: 'days' },
    { value: 'weeks', label: 'weeks' },
    { value: 'months', label: 'months' },
    { value: 'years', label: 'years' },
    { value: 'indefinite', label: 'indefinite' }
  ];

  // Helper to check if a prescription has any input (excluding units)
  const hasPrescriptionInput = (prescription) => {
    return prescription.medicine_name.trim() !== '' ||
           prescription.dosage.trim() !== '' ||
           prescription.frequency.trim() !== '' ||
           prescription.duration.trim() !== '';
  };

  // Validation function
  const validateForm = () => {
    const newErrors = {};

    // Diagnosis is mandatory
    if (!diagnosisNote.trim()) {
      newErrors.diagnosis = 'Diagnosis is required';
    }

    // Validate prescriptions - only check if ANY input exists (excluding units)
    prescriptions.forEach((prescription, index) => {
      if (hasPrescriptionInput(prescription)) {
        if (!prescription.medicine_name.trim()) {
          newErrors[`prescription_${index}_medicine`] = 'Medicine name is required if other fields have input';
        }
        if (!prescription.dosage.trim()) {
          newErrors[`prescription_${index}_dosage`] = 'Dosage is required if other fields have input';
        }
        if (!prescription.frequency.trim()) {
          newErrors[`prescription_${index}_frequency`] = 'Frequency is required if other fields have input';
        }
        if (!prescription.duration.trim()) {
          newErrors[`prescription_${index}_duration`] = 'Duration is required if other fields have input';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Prescription functions
  const addPrescriptionRow = () => {
    setPrescriptions([...prescriptions, { 
      medicine_name: '', 
      dosage: '', 
      dosage_unit: 'mg',
      frequency: '', 
      duration: '',
      duration_unit: 'days'
    }]);
  };

  const updatePrescription = (index, field, value) => {
    const newPrescriptions = [...prescriptions];
    newPrescriptions[index][field] = value;
    setPrescriptions(newPrescriptions);
    
    // Clear error for this field when user starts typing
    if (errors[`prescription_${index}_${field}`]) {
      const newErrors = { ...errors };
      delete newErrors[`prescription_${index}_${field}`];
      setErrors(newErrors);
    }
  };

  const removePrescriptionRow = (index) => {
    if (prescriptions.length > 1) {
      setPrescriptions(prescriptions.filter((_, i) => i !== index));
      
      // Clean up errors for removed prescription
      const newErrors = { ...errors };
      Object.keys(newErrors).forEach(key => {
        if (key.startsWith(`prescription_${index}_`)) {
          delete newErrors[key];
        }
      });
      setErrors(newErrors);
    }
  };

  // Procedure functions
  const addProcedureRow = () => {
    setProcedures([...procedures, { procedure_name: '', notes: '' }]);
  };

  const updateProcedure = (index, field, value) => {
    const newProcedures = [...procedures];
    newProcedures[index][field] = value;
    setProcedures(newProcedures);
  };

  const removeProcedureRow = (index) => {
    if (procedures.length > 1) {
      setProcedures(procedures.filter((_, i) => i !== index));
    }
  };

  // Clear diagnosis error when typing
  const handleDiagnosisChange = (e) => {
    setDiagnosisNote(e.target.value);
    if (errors.diagnosis) {
      setErrors({ ...errors, diagnosis: '' });
    }
  };

  // Form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      alert('Please fix the errors in the form');
      return;
    }

    // Filter out prescriptions that have no input (excluding units)
    const validPrescriptions = prescriptions.filter(p => hasPrescriptionInput(p));

    // Filter valid procedures
    const validProcedures = procedures.filter(p => 
      p.procedure_name.trim()
    );

    // Prepare record data with combined dosage and duration
    const recordData = {
      appointment_id: appointment.appointment_id,
      patient_id: appointment.patient_id,
      patient_name: patientInfo?.full_name || appointment.patient_name,
      doctor_id: doctor.staff_id,
      doctor_name: doctor.full_name,
      record_date: new Date().toISOString().split('T')[0],
      clinic_id: doctor.clinic_id,
      diagnosis_note: diagnosisNote,
      prescriptions: validPrescriptions.map(p => ({
        medicine_name: p.medicine_name,
        dosage: `${p.dosage} ${p.dosage_unit}`,
        frequency: p.frequency,
        duration: `${p.duration} ${p.duration_unit}`
      })),
      procedures: validProcedures.map(p => ({
        procedure_name: p.procedure_name,
        procedure_notes: p.notes || ''
      }))
    };

    console.log('Submitting medical record:', JSON.stringify(recordData, null, 2));
    onSave(recordData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-container large-modal">
        <div className="modal-header">
          <h2 className="modal-title">Add Medical Record</h2>
          <button className="close-button" onClick={onCancel}>×</button>
        </div>
        
        <form onSubmit={handleSubmit} className="modal-content">
          {/* Diagnosis Section - MANDATORY */}
          <div className="form-section">
            <h3 className="section-subtitle">Diagnosis <span style={{ color: 'red' }}>*</span></h3>
            <div className="form-group">
              <textarea
                className={`input textarea ${errors.diagnosis ? 'error-border' : ''}`}
                placeholder="Enter diagnosis notes (required)..."
                value={diagnosisNote}
                onChange={handleDiagnosisChange}
                rows={4}
                required
              />
              {errors.diagnosis && (
                <div className="error-message">{errors.diagnosis}</div>
              )}
            </div>
          </div>

          {/* Prescriptions Section */}
          <div className="form-section">
            <h3 className="section-subtitle">Prescriptions <small className="form-hint">Optional - leave all input fields empty if no prescription needed.</small></h3>
            <div className="form-group">
              {prescriptions.map((prescription, index) => (
                <div 
                  key={index} 
                  className="prescription-form-row"
                  style={{ 
                    border: hasPrescriptionInput(prescription) && (
                      errors[`prescription_${index}_medicine`] || 
                      errors[`prescription_${index}_dosage`] || 
                      errors[`prescription_${index}_frequency`] || 
                      errors[`prescription_${index}_duration`]
                    ) ? '2px solid #f44336' : '1px solid #e0e0e0'
                  }}
                >
                  {/* Medicine Name */}
                  <div>
                    <div className="field-with-help">
                      <input
                        type="text"
                        className={`input ${errors[`prescription_${index}_medicine`] ? 'error-border' : ''}`}
                        placeholder="Medicine name"
                        value={prescription.medicine_name}
                        onChange={(e) => updatePrescription(index, 'medicine_name', e.target.value)}
                      />
                      <div className="field-help-text">e.g., Amoxicillin, Paracetamol</div>
                    </div>
                    {errors[`prescription_${index}_medicine`] && (
                      <div className="error-message">{errors[`prescription_${index}_medicine`]}</div>
                    )}
                  </div>

                  {/* Dosage with Unit */}
                  <div>
                    <div className="field-with-help">
                      <div className="input-unit-group">
                        <input
                          type="text"
                          className={`input ${errors[`prescription_${index}_dosage`] ? 'error-border' : ''}`}
                          placeholder="Dosage"
                          value={prescription.dosage}
                          onChange={(e) => updatePrescription(index, 'dosage', e.target.value)}
                        />
                        <select
                          className="input-unit"
                          value={prescription.dosage_unit}
                          onChange={(e) => updatePrescription(index, 'dosage_unit', e.target.value)}
                        >
                          {dosageUnits.map(unit => (
                            <option key={unit.value} value={unit.value}>
                              {unit.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field-help-text">e.g., 500</div>
                    </div>
                    {errors[`prescription_${index}_dosage`] && (
                      <div className="error-message">{errors[`prescription_${index}_dosage`]}</div>
                    )}
                  </div>

                  {/* Frequency */}
                  <div>
                    <div className="field-with-help">
                      <input
                        type="text"
                        className={`input ${errors[`prescription_${index}_frequency`] ? 'error-border' : ''}`}
                        placeholder="Frequency"
                        value={prescription.frequency}
                        onChange={(e) => updatePrescription(index, 'frequency', e.target.value)}
                      />
                      <div className="field-help-text">e.g., 3 times daily</div>
                    </div>
                    {errors[`prescription_${index}_frequency`] && (
                      <div className="error-message">{errors[`prescription_${index}_frequency`]}</div>
                    )}
                  </div>

                  {/* Duration with Unit */}
                  <div>
                    <div className="field-with-help">
                      <div className="input-unit-group">
                        <input
                          type="text"
                          className={`input ${errors[`prescription_${index}_duration`] ? 'error-border' : ''}`}
                          placeholder="Duration"
                          value={prescription.duration}
                          onChange={(e) => updatePrescription(index, 'duration', e.target.value)}
                        />
                        <select
                          className="input-unit"
                          value={prescription.duration_unit}
                          onChange={(e) => updatePrescription(index, 'duration_unit', e.target.value)}
                        >
                          {durationUnits.map(unit => (
                            <option key={unit.value} value={unit.value}>
                              {unit.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field-help-text">e.g., 7</div>
                    </div>
                    {errors[`prescription_${index}_duration`] && (
                      <div className="error-message">{errors[`prescription_${index}_duration`]}</div>
                    )}
                  </div>

                  {/* Remove Button */}
                  <div>
                    {prescriptions.length > 1 && (
                      <button
                        type="button"
                        className="remove-button"
                        onClick={() => removePrescriptionRow(index)}
                        style={{ height: '44px' }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
              
              <div style={{ marginTop: '1rem' }}>
                <button
                  type="button"
                  className="action-button medical-button"
                  onClick={addPrescriptionRow}
                >
                  + Add Prescription Row
                </button>
              </div>
            </div>
          </div>

          {/* Procedures Section */}
          <div className="form-section">
            <h3 className="section-subtitle">Procedures & Treatments <small className="form-hint">Optional - leave all fields empty if no procedures performed</small></h3>
            <div className="form-group">
              <label className="label">Procedures</label>
              {procedures.map((procedure, index) => (
                <div key={index} className="procedure-form-row">
                  <div>
                    <input
                      type="text"
                      className="input"
                      placeholder="Procedure name"
                      value={procedure.procedure_name}
                      onChange={(e) => updateProcedure(index, 'procedure_name', e.target.value)}
                    />
                    <div className="field-help-text">e.g., X-ray, Blood test</div>
                  </div>
                  <div>
                    <input
                      type="text"
                      className="input"
                      placeholder="Notes"
                      value={procedure.notes}
                      onChange={(e) => updateProcedure(index, 'notes', e.target.value)}
                    />
                    <div className="field-help-text">Additional details</div>
                  </div>
                  <div>
                    {procedures.length > 1 && (
                      <button
                        type="button"
                        className="remove-button"
                        onClick={() => removeProcedureRow(index)}
                        style={{ height: '44px' }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="action-button medical-button"
                onClick={addProcedureRow}
                style={{ marginTop: '0.5rem' }}
              >
                + Add Procedure Row
              </button>
            </div>
          </div>

          {/* Form Actions */}
          <div className="form-actions">
            <button 
              type="submit" 
              className="action-button save-button"
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save Complete Record'}
            </button>
            <button 
              type="button" 
              className="action-button cancel-button" 
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MedicalRecordForm;