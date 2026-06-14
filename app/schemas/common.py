from pydantic import BaseModel, Field


class MessageResponse(BaseModel):
    message: str


class JobCreatedResponse(BaseModel):
    job_id: int = Field(gt=0)
