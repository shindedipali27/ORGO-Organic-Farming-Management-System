package com.orgo.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "farmer_daily_checklists",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_farmer_daily_checklist_farmer_date",
        columnNames = {"farmer_id", "checklist_date"}
    )
)
public class FarmerDailyChecklist {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "farmer_id", nullable = false)
    private Long farmerId;

    @Column(name = "checklist_date", nullable = false)
    private LocalDate checklistDate;

    @Column(name = "water_checked", nullable = false)
    private boolean waterChecked;

    @Column(name = "crop_health_checked", nullable = false)
    private boolean cropHealthChecked;

    @Column(name = "pests_checked", nullable = false)
    private boolean pestsChecked;

    @Column(name = "records_updated", nullable = false)
    private boolean recordsUpdated;

    public FarmerDailyChecklist() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getFarmerId() { return farmerId; }
    public void setFarmerId(Long farmerId) { this.farmerId = farmerId; }

    public LocalDate getChecklistDate() { return checklistDate; }
    public void setChecklistDate(LocalDate checklistDate) { this.checklistDate = checklistDate; }

    public boolean isWaterChecked() { return waterChecked; }
    public void setWaterChecked(boolean waterChecked) { this.waterChecked = waterChecked; }

    public boolean isCropHealthChecked() { return cropHealthChecked; }
    public void setCropHealthChecked(boolean cropHealthChecked) { this.cropHealthChecked = cropHealthChecked; }

    public boolean isPestsChecked() { return pestsChecked; }
    public void setPestsChecked(boolean pestsChecked) { this.pestsChecked = pestsChecked; }

    public boolean isRecordsUpdated() { return recordsUpdated; }
    public void setRecordsUpdated(boolean recordsUpdated) { this.recordsUpdated = recordsUpdated; }
}
