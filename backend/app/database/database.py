from sqlalchemy import create_engine, Column, Integer, String, DateTime, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv
from datetime import datetime

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./monitoring.db")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class AgentData(Base):
    __tablename__ = "agent_data"
    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(String, index=True)
    data = Column(JSON)  # Store processes, system_info as JSON
    timestamp = Column(DateTime)


class AgentAction(Base):
    __tablename__ = "agent_actions"

    id = Column(Integer, primary_key=True, index=True)
    machine_id = Column(String, index=True, nullable=False)
    action_type = Column(String, index=True, nullable=False)
    payload = Column(JSON, default=dict)
    status = Column(String, index=True, default="pending")
    result = Column(JSON, nullable=True)
    error = Column(String, nullable=True)
    requested_by = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

Base.metadata.create_all(bind=engine)