from typing import Literal

from pydantic import BaseModel


class ApiRootResponse(BaseModel):
    version: Literal["v1"] = "v1"
