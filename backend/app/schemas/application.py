from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ApplicationStatus = Literal[
    "Applied",
    "Assessment",
    "Interview",
    "Offer",
    "Rejected",
]


class ApplicationCreate(BaseModel):
    company: str = Field(..., min_length=1, max_length=120, description="Company name")
    role: str = Field(..., min_length=1, max_length=120, description="Job role or title")
    status: ApplicationStatus = Field(default="Applied", description="Current application stage")
    applied_date: date = Field(default_factory=date.today, description="Date applied")
    deadline: date | None = Field(default=None, description="Application or stage deadline")
    interview_date: date | None = Field(default=None, description="Interview date")
    job_url: str | None = Field(default=None, max_length=500, description="Posting URL")
    notes: str | None = Field(default=None, description="Personal notes or recruiter info")

    @field_validator("company", "role")
    @classmethod
    def validate_non_empty(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty or whitespace only")
        return value

    @field_validator("job_url")
    @classmethod
    def validate_job_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            return None
        if not (value.startswith("http://") or value.startswith("https://")):
            raise ValueError("Job link must start with http:// or https://")
        return value


class ApplicationUpdate(BaseModel):
    company: str | None = Field(default=None, min_length=1, max_length=120)
    role: str | None = Field(default=None, min_length=1, max_length=120)
    status: ApplicationStatus | None = None
    applied_date: date | None = None
    deadline: date | None = None
    interview_date: date | None = None
    job_url: str | None = Field(default=None, max_length=500)
    notes: str | None = None

    @field_validator("company", "role")
    @classmethod
    def validate_non_empty(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty or whitespace only")
        return value

    @field_validator("job_url")
    @classmethod
    def validate_job_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            return None
        if not (value.startswith("http://") or value.startswith("https://")):
            raise ValueError("Job link must start with http:// or https://")
        return value


class ApplicationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company: str
    role: str
    status: ApplicationStatus
    applied_date: date
    deadline: date | None
    interview_date: date | None
    job_url: str | None
    notes: str | None
    created_at: datetime | None = None


class PaginatedApplications(BaseModel):
    items: list[ApplicationOut]
    total: int
    page: int
    limit: int
    total_pages: int


class DashboardStats(BaseModel):
    total: int
    interviews: int
    offers: int
    pending: int
    applied: int = 0
    assessment: int = 0
    rejected: int = 0


class ErrorResponse(BaseModel):
    detail: str
