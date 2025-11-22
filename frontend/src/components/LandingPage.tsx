import React, { useState } from 'react';

interface LandingPageProps {
    onStart: (gender: string, preferredGender: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStart }) => {
    const [gender, setGender] = useState('');
    const [preferredGender, setPreferredGender] = useState('');
    const [agreed, setAgreed] = useState(false);

    const handleStart = () => {
        if (gender && preferredGender && agreed) {
            onStart(gender, preferredGender);
        }
    };

    return (
        <div className="landing-container">
            <h1>CallZo</h1>
            <p>Connect with strangers safely.</p>

            <div className="form-group">
                <label>I am:</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)}>
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                </select>
            </div>

            <div className="form-group">
                <label>I want to meet:</label>
                <select value={preferredGender} onChange={(e) => setPreferredGender(e.target.value)}>
                    <option value="">Select Preference</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Any">Any</option>
                    <option value="Other">Other</option>
                </select>
            </div>

            <div className="form-group">
                <label>
                    <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                    I am 18+ and agree to the community guidelines.
                </label>
            </div>

            <button disabled={!gender || !preferredGender || !agreed} onClick={handleStart}>
                Start
            </button>

            <div className="footer">
                <p>Community Guidelines: No nudity, harassment, or illegal content.</p>
            </div>
        </div>
    );
};
