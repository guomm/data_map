from pydantic import BaseModel, Field


class FieldDefinitionRequest(BaseModel):
    field_name: str = Field(min_length=1, max_length=128)
    field_type: str = Field(min_length=1, max_length=128)
    nullable: bool = True
    comment: str = ""
    business_definition: str = ""


class CreateTableRequest(BaseModel):
    platform: str
    database_name: str = Field(min_length=1, max_length=128)
    table_name: str = Field(min_length=1, max_length=128)
    table_comment: str = ""
    applicant_id: int
    fields: list[FieldDefinitionRequest]


class ApprovalRequest(BaseModel):
    approver_id: int
    comment: str = ""


class TableRequestResponse(BaseModel):
    id: int
    platform: str
    database_name: str
    table_name: str
    status: str
    execution_status: str
    generated_ddl: str = ""
