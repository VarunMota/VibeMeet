from pydantic import BaseModel
from typing import Optional
from enum import Enum
import time

class Gender(str, Enum):
    MALE = "Male"
    FEMALE = "Female"
    OTHER = "Other"

class PreferredGender(str, Enum):
    MALE = "Male"
    FEMALE = "Female"
    ANY = "Any"
    OTHER = "Other"

class SessionStart(BaseModel):
    gender: Gender
    preferred_gender: PreferredGender

class ReportRequest(BaseModel):
    reported_session_id: str
    reason: str

class UserSession:
    def __init__(self, session_id: str, gender: Gender, preferred_gender: PreferredGender):
        self.session_id = session_id
        self.gender = gender
        self.preferred_gender = preferred_gender
        self.is_banned = False
        self.reports_count = 0
        self.created_at = time.time()
        self.last_seen_at = time.time()
        self.current_room_id: Optional[str] = None

class Room:
    def __init__(self, room_id: str, participant1_id: str, participant2_id: str):
        self.room_id = room_id
        self.participant1_id = participant1_id
        self.participant2_id = participant2_id
        self.started_at = time.time()
