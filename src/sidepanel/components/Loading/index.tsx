import React from 'react'
import './style.less'

const Loading: React.FC = () => {
    return (
        <div className="loading-container">
            <div className="loading-spinner">
                <div className="spinner"></div>
            </div>
            <div className="loading-text">正在加载...</div>
        </div>
    )
}

export default Loading
