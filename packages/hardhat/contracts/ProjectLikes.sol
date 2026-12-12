// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ProjectLikes
 * @notice Децентрализованная система лайков для проектов внутри студенческой группы.
 */
contract ProjectLikes {
    struct Project {
        uint256 id;
        string title;
        string description;
        address author;
        uint256 likesCount;
        bool exists;
    }

    uint256 public projectsCount;
    mapping(uint256 => Project) public projects;
    // projectId => (адрес голосующего => поставил ли лайк)
    mapping(uint256 => mapping(address => bool)) public hasLiked;

    event ProjectCreated(
        uint256 indexed projectId,
        string title,
        address indexed author
    );

    event ProjectLiked(
        uint256 indexed projectId,
        address indexed voter,
        uint256 newLikesCount
    );

    /**
     * @notice Добавляет новый проект группы в реестр.
     */
    function createProject(
        string memory _title,
        string memory _description
    ) external {
        require(bytes(_title).length > 0, "Title cannot be empty");

        projectsCount++;
        projects[projectsCount] = Project({
            id: projectsCount,
            title: _title,
            description: _description,
            author: msg.sender,
            likesCount: 0,
            exists: true
        });

        emit ProjectCreated(projectsCount, _title, msg.sender);
    }

    /**
     * @notice Ставит лайк проекту (защита от повторного голоса и накрутки автором).
     */
    function likeProject(uint256 _projectId) external {
        require(projects[_projectId].exists, "Project does not exist");
        require(!hasLiked[_projectId][msg.sender], "You have already liked this project");
        require(projects[_projectId].author != msg.sender, "Author cannot like own project");

        hasLiked[_projectId][msg.sender] = true;
        projects[_projectId].likesCount++;

        emit ProjectLiked(_projectId, msg.sender, projects[_projectId].likesCount);
    }

    /**
     * @notice Возвращает данные одного проекта по ID.
     */
    function getProject(uint256 _projectId) external view returns (Project memory) {
        require(projects[_projectId].exists, "Project does not exist");
        return projects[_projectId];
    }

    /**
     * @notice Возвращает массив всех проектов для отображения во фронтенде.
     */
    function getAllProjects() external view returns (Project[] memory) {
        Project[] memory allProjects = new Project[](projectsCount);
        for (uint256 i = 1; i <= projectsCount; i++) {
            allProjects[i - 1] = projects[i];
        }
        return allProjects;
    }
}